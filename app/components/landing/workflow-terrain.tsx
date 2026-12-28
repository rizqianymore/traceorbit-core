import { useEffect, useRef, useState } from "react"
import type * as Three from "three"

export type MarkerScreen = { x: number; y: number; visible: boolean }
export type TerrainStatus = "loading" | "webgl" | "fallback"
type StaticMode = "webgl" | "static"

const WIDTH = 4.8
const DEPTH = 3.9
const PRINT_CENTER = { x: 0.5, z: -0.4 }
const MARKER_XZ: Array<[number, number]> = [
  [-1.85, 1.45],
  [-0.55, 0.45],
  [PRINT_CENTER.x, PRINT_CENTER.z],
  [1.7, -1.3],
]
const PATH_STOPS = [
  [0, 0.02],
  [0.1, 0.04],
  [0.23, 0.12],
  [0.31, 0.36],
  [0.44, 0.4],
  [0.53, 0.68],
  [0.72, 0.72],
  [0.81, 1],
  [1, 1],
]
const CAMERA_KEYS = [
  { p: 0, pos: [-0.85, 4.8, 3.2], look: [-0.3, 0.04, 0.05] },
  { p: 0.1, pos: [-0.82, 4.75, 3.18], look: [-0.3, 0.05, 0.05] },
  { p: 0.23, pos: [-0.72, 4.55, 3.1], look: [-0.25, 0.06, 0.04] },
  { p: 0.31, pos: [-0.6, 4.3, 2.95], look: [-0.2, 0.07, 0.02] },
  { p: 0.44, pos: [-0.45, 4.0, 2.85], look: [-0.12, 0.09, -0.06] },
  { p: 0.53, pos: [0.3, 2.75, 2.55], look: [0.36, 0.11, -0.3] },
  { p: 0.62, pos: [0.55, 2.35, 2.35], look: [0.46, 0.12, -0.36] },
  { p: 0.72, pos: [0.55, 2.35, 2.35], look: [0.46, 0.12, -0.36] },
  { p: 0.81, pos: [0.15, 3.1, 2.74], look: [0.25, 0.1, -0.24] },
  { p: 0.94, pos: [0.15, 3.1, 2.74], look: [0.25, 0.1, -0.24] },
  { p: 1, pos: [-0.7, 4.8, 3.6], look: [-0.2, 0.06, 0.02] },
]

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp01((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function hash2(ix: number, iz: number) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function noise2(x: number, z: number) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return (a * (1 - ux) + b * ux) * (1 - uz) + (c * (1 - ux) + d * ux) * uz
}

function fbm(x: number, z: number, octaves: number) {
  let amplitude = 0.5
  let frequency = 1
  let sum = 0
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise2(x * frequency + i * 3.7, z * frequency - i * 2.4)
    norm += amplitude
    amplitude *= 0.5
    frequency *= 2.03
  }
  return sum / norm
}

function baseHeight(x: number, z: number) {
  const nx = x * 1.05
  const nz = z * 0.95
  const broad = fbm(nx + 0.4, nz - 0.8, 3)
  const detail = fbm(nx * 2.4 + 5.1, nz * 2.2 - 3.4, 4)
  const ridge = 1 - Math.abs(fbm(nx * 0.85 - 2.2, nz * 0.8 + 1.7, 3) * 2 - 1)
  let height = broad * 0.38 + detail * 0.15 + ridge * ridge * 0.24 - 0.24

  const valley = Math.exp(-Math.pow((z + x * 0.32 - 0.55) / 0.55, 2)) * 0.11
  height -= valley

  const ex = Math.max(0, (Math.abs(x) - 1.85) / 0.55)
  const ez = Math.max(0, (Math.abs(z) - 1.5) / 0.5)
  height -= (ex * ex + ez * ez) * 0.42
  return height
}

function printAt(x: number, z: number) {
  const dx = x - PRINT_CENTER.x
  const dz = z - PRINT_CENTER.z
  const radius = Math.sqrt(dx * dx + dz * dz)
  if (radius > 1.08) return { mask: 0, ridge: 0 }

  const angle = Math.atan2(dz, dx)
  const warp = (fbm(x * 3.1 + 7, z * 3.1 - 2, 3) - 0.5) * 0.09
  const warped = radius + warp
  const phase =
    warped * 50 +
    angle * 1.65 +
    fbm(x * 2.2 - 4, z * 2.2 + 9, 2) * 3.4
  const ridge = Math.sin(phase)
  const mask = 1 - smoothstep(0.68, 0.98, radius + warp)

  return { mask, ridge }
}

function surfaceHeight(x: number, z: number) {
  const print = printAt(x, z)
  return baseHeight(x, z) + print.mask * (print.ridge * 0.022 + 0.012)
}

function pathProgress(progress: number) {
  for (let i = 0; i < PATH_STOPS.length - 1; i++) {
    const [p0, t0] = PATH_STOPS[i]
    const [p1, t1] = PATH_STOPS[i + 1]
    if (progress <= p1) {
      const k = clamp01((progress - p0) / Math.max(0.0001, p1 - p0))
      const eased = k * k * (3 - 2 * k)
      return t0 + (t1 - t0) * eased
    }
  }
  return 1
}

// Fingerprint glow runs only across the decision window, including its fades.
function printAmount(progress: number) {
  return smoothstep(0.44, 0.54, progress) * (1 - smoothstep(0.72, 0.82, progress))
}

function cameraPose(progress: number) {
  let index = 0
  for (let i = 0; i < CAMERA_KEYS.length - 1; i++) {
    if (progress <= CAMERA_KEYS[i + 1].p) {
      index = i
      break
    }
    index = i
  }
  const a = CAMERA_KEYS[index]
  const b = CAMERA_KEYS[index + 1] ?? a
  const k = b.p === a.p ? 0 : clamp01((progress - a.p) / (b.p - a.p))
  const eased = k * k * (3 - 2 * k)
  return {
    pos: [
      a.pos[0] + (b.pos[0] - a.pos[0]) * eased,
      a.pos[1] + (b.pos[1] - a.pos[1]) * eased,
      a.pos[2] + (b.pos[2] - a.pos[2]) * eased,
    ],
    look: [
      a.look[0] + (b.look[0] - a.look[0]) * eased,
      a.look[1] + (b.look[1] - a.look[1]) * eased,
      a.look[2] + (b.look[2] - a.look[2]) * eased,
    ],
  }
}

const TERRAIN_VERTEX = `
attribute vec2 aPrint;
varying vec3 vNormal;
varying float vHeight;
varying vec2 vPrint;
varying vec2 vPosXZ;
varying float vFogDepth;

void main() {
  vNormal = normal;
  vHeight = position.y;
  vPrint = aPrint;
  vPosXZ = position.xz;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vFogDepth = -mvPosition.z;
  gl_Position = projectionMatrix * mvPosition;
}
`

const TERRAIN_FRAGMENT = `
precision highp float;

uniform float uTime;
uniform float uActive;
uniform float uReveal;
uniform float uContourBoost;
uniform vec3 uBase;
uniform vec3 uHighlight;
uniform vec3 uSignal;
uniform vec3 uDeep;
uniform vec2 uFpCenter;

varying vec3 vNormal;
varying float vHeight;
varying vec2 vPrint;
varying vec2 vPosXZ;
varying float vFogDepth;

void main() {
  vec3 n = normalize(vNormal);
  float key = max(dot(n, normalize(vec3(-0.55, 0.82, 0.38))), 0.0);
  float fill = max(dot(n, normalize(vec3(0.62, 0.24, -0.48))), 0.0);

  vec3 color = uBase * (0.42 + key * 0.92);
  color += uHighlight * key * key * 0.16;
  color += uHighlight * fill * 0.07;

  // Dense topographic contours with a faint secondary set.
  float hScale = vHeight * 22.0;
  float band = abs(fract(hScale + 0.5) - 0.5);
  float line = 1.0 - smoothstep(0.12, 0.2, band);
  float hScale2 = vHeight * 48.0;
  float band2 = abs(fract(hScale2 + 0.5) - 0.5);
  float line2 = 1.0 - smoothstep(0.1, 0.19, band2);
  float contour = line * 0.55 + line2 * 0.16;
  color = mix(color, uHighlight, contour * (0.34 + uContourBoost * 0.18));

  // Fingerprint ridges stay part of the geology until the decision stage.
  float ridge = smoothstep(0.28, 0.92, vPrint.x) * vPrint.y;
  float breath = 0.76 + 0.24 * sin(uTime * 1.5);
  vec3 printColor = mix(uHighlight, uSignal, uActive);
  color += printColor * ridge * (0.055 + uActive * 0.62 * breath);

  float centerDist = length(vPosXZ - uFpCenter);
  float centerPulse = exp(-centerDist * centerDist / 0.018);
  color += uSignal * centerPulse * uActive * (0.14 + 0.16 * sin(uTime * 2.1));

  // Deep shadow pockets and a soft rim vignette.
  color = mix(color, uDeep, clamp(1.0 - abs(n.y), 0.0, 1.0) * 0.34);
  float rim = smoothstep(2.0, 3.15, length(vPosXZ * vec2(0.95, 1.04)));
  color = mix(color, uDeep, rim * 0.92);

  float haze = smoothstep(5.4, 9.5, vFogDepth);
  color = mix(color, uDeep, haze * 0.55);

  gl_FragColor = vec4(color, uReveal);
}
`

const PATH_VERTEX = `
varying float vU;
void main() {
  vU = uv.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const PATH_FRAGMENT = `
precision highp float;
uniform float uProgress;
uniform float uTime;
uniform float uReveal;
uniform float uGlow;
uniform vec3 uSignal;
uniform vec3 uCore;

varying float vU;

void main() {
  float passed = smoothstep(uProgress, uProgress - 0.008, vU);
  float head = exp(-pow((vU - uProgress) / 0.022, 2.0));
  float dash = step(0.42, fract(vU * 92.0));
  float alpha;
  vec3 color;
  if (uGlow > 0.5) {
    color = uSignal;
    alpha = passed * 0.22 + head * 0.35 * (0.7 + 0.3 * sin(uTime * 3.2));
  } else {
    color = mix(vec3(0.33, 0.37, 0.41), uSignal, passed);
    color = mix(color, uCore, head * 0.55);
    alpha = mix(0.28, 0.92, passed) * mix(dash, 1.0, passed);
  }
  gl_FragColor = vec4(color, alpha * uReveal);
}
`

function createScene(
  THREE: typeof Three,
  canvas: HTMLCanvasElement,
  container: HTMLDivElement,
  options: {
    getProgress: () => number
    onMarkers: (markers: MarkerScreen[]) => void
  }
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NoToneMapping

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30)
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches

  const segmentsX = reducedMotion ? 96 : window.innerWidth < 900 ? 128 : 192
  const segmentsZ = reducedMotion ? 80 : window.innerWidth < 900 ? 108 : 156
  const terrainGeometry = new THREE.PlaneGeometry(
    WIDTH,
    DEPTH,
    segmentsX,
    segmentsZ
  )
  terrainGeometry.rotateX(-Math.PI / 2)

  const position = terrainGeometry.attributes.position
  const printValues = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const print = printAt(x, z)
    position.setY(i, surfaceHeight(x, z))
    printValues[i * 2] = (print.ridge + 1) * 0.5
    printValues[i * 2 + 1] = print.mask
  }
  position.needsUpdate = true
  terrainGeometry.setAttribute(
    "aPrint",
    new THREE.BufferAttribute(printValues, 2)
  )
  terrainGeometry.computeVertexNormals()

  const terrainMaterial = new THREE.ShaderMaterial({
    vertexShader: TERRAIN_VERTEX,
    fragmentShader: TERRAIN_FRAGMENT,
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uReveal: { value: 0 },
      uContourBoost: { value: 0 },
      uBase: { value: new THREE.Color("#14171b") },
      uHighlight: { value: new THREE.Color("#718392") },
      uSignal: { value: new THREE.Color("#7dd3fc") },
      uDeep: { value: new THREE.Color("#000000") },
      uFpCenter: {
        value: new THREE.Vector2(PRINT_CENTER.x, PRINT_CENTER.z),
      },
    },
  })

  const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial)
  terrain.frustumCulled = false
  scene.add(terrain)

  const route = new THREE.CatmullRomCurve3(
    MARKER_XZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
    0.5
  )
  const routeSamples = route
    .getPoints(120)
    .map(
      (point) =>
        new THREE.Vector3(
          point.x,
          surfaceHeight(point.x, point.z),
          point.z
        )
    )
  const smoothSamples = routeSamples.map((point, index) => {
    let total = 0
    let count = 0
    for (let offset = -3; offset <= 3; offset++) {
      const sample = routeSamples[index + offset]
      if (!sample) continue
      total += sample.y
      count++
    }
    return new THREE.Vector3(point.x, total / count + 0.065, point.z)
  })
  const curve = new THREE.CatmullRomCurve3(
    smoothSamples,
    false,
    "centripetal",
    0.5
  )

  const pathGeometry = new THREE.TubeGeometry(curve, 240, 0.013, 5, false)
  const pathMaterial = new THREE.ShaderMaterial({
    vertexShader: PATH_VERTEX,
    fragmentShader: PATH_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uGlow: { value: 0 },
      uSignal: { value: new THREE.Color("#7dd3fc") },
      uCore: { value: new THREE.Color("#d9f4ff") },
    },
  })
  const path = new THREE.Mesh(pathGeometry, pathMaterial)
  scene.add(path)

  const glowGeometry = new THREE.TubeGeometry(curve, 240, 0.045, 5, false)
  const glowMaterial = new THREE.ShaderMaterial({
    vertexShader: PATH_VERTEX,
    fragmentShader: PATH_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uGlow: { value: 1 },
      uSignal: { value: new THREE.Color("#7dd3fc") },
      uCore: { value: new THREE.Color("#d9f4ff") },
    },
  })
  const glow = new THREE.Mesh(glowGeometry, glowMaterial)
  scene.add(glow)

  const headMaterial = new THREE.MeshBasicMaterial({
    color: "#d9f4ff",
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const headGeometry = new THREE.SphereGeometry(0.028, 12, 10)
  const head = new THREE.Mesh(headGeometry, headMaterial)
  scene.add(head)

  const trailMaterial = new THREE.MeshBasicMaterial({
    color: "#7dd3fc",
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const trailGeometry = new THREE.SphereGeometry(0.016, 8, 6)
  const trails = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(trailGeometry, trailMaterial.clone())
    scene.add(mesh)
    return mesh
  })

  const dustCount = 10
  const dustGeometry = new THREE.BufferGeometry()
  dustGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(dustCount * 3), 3)
  )
  const dustMaterial = new THREE.PointsMaterial({
    color: "#d9f4ff",
    size: 0.016,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const dust = new THREE.Points(dustGeometry, dustMaterial)
  scene.add(dust)

  const markers = MARKER_XZ.map(([x, z]) => {
    const y = surfaceHeight(x, z) + 0.075
    return new THREE.Vector3(x, y, z)
  })

  const targetParallax = { x: 0, y: 0 }
  const parallax = { x: 0, y: 0 }
  let cameraProgress = 0
  let reveal = 0
  let activeAmount = 0
  let contourAmount = 0

  const targetVector = new THREE.Vector3()
  const ndc = new THREE.Vector3()
  const rightVector = new THREE.Vector3()
  const upAxis = new THREE.Vector3(0, 1, 0)
  const deg = THREE.MathUtils.degToRad

  const handlePointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    if (event.pointerType === "touch") return
    targetParallax.x = (((event.clientX - rect.left) / rect.width) * 2 - 1) * 1
    targetParallax.y = (((event.clientY - rect.top) / rect.height) * 2 - 1) * 1
  }
  const handlePointerLeave = () => {
    targetParallax.x = 0
    targetParallax.y = 0
  }
  container.addEventListener("pointermove", handlePointerMove)
  container.addEventListener("pointerleave", handlePointerLeave)

  const resize = () => {
    const rect = container.getBoundingClientRect()
    const width = Math.max(1, Math.floor(rect.width))
    const height = Math.max(1, Math.floor(rect.height))
    const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  resize()

  const updateCamera = (progress: number, dt: number) => {
    cameraProgress = THREE.MathUtils.damp(cameraProgress, progress, 4.2, dt)
    parallax.x = THREE.MathUtils.damp(parallax.x, targetParallax.x, 5.5, dt)
    parallax.y = THREE.MathUtils.damp(parallax.y, targetParallax.y, 5.5, dt)

    const nextPose = cameraPose(cameraProgress)
    targetVector.set(nextPose.look[0], nextPose.look[1], nextPose.look[2])
    camera.position.set(nextPose.pos[0], nextPose.pos[1], nextPose.pos[2])
    const offset = camera.position.clone().sub(targetVector)
    offset.applyAxisAngle(upAxis, parallax.x * deg(4))
    rightVector.crossVectors(offset, upAxis).normalize()
    offset.applyAxisAngle(rightVector, parallax.y * deg(2))
    camera.position.copy(targetVector).add(offset)
    camera.lookAt(targetVector)
    camera.updateMatrixWorld()
  }

  const updatePath = (time: number, currentProgress: number) => {
    const t = pathProgress(currentProgress)
    pathMaterial.uniforms.uProgress.value = t
    glowMaterial.uniforms.uProgress.value = t
    pathMaterial.uniforms.uTime.value = time
    glowMaterial.uniforms.uTime.value = time

    const headT = Math.max(0, Math.min(1, t))
    const headPoint = curve.getPointAt(headT)
    head.position.copy(headPoint)
    const beat = reducedMotion
      ? 1
      : 1 + 0.22 * Math.sin(time * 3.1)
    head.scale.setScalar(beat)
    headMaterial.opacity = 0.9

    for (let i = 0; i < trails.length; i++) {
      const trailT = Math.max(0, headT - (i + 1) * 0.016)
      const trailPoint = curve.getPointAt(trailT)
      trails[i].position.copy(trailPoint)
      const material = trails[i].material as Three.MeshBasicMaterial
      material.opacity = (0.38 - i * 0.1) * clamp01(t * 8)
      trails[i].scale.setScalar(1 - i * 0.15)
    }

    const dustPosition = dustGeometry.attributes
      .position as Three.BufferAttribute
    for (let i = 0; i < dustCount; i++) {
      const cycle = ((time * 0.045 + i / dustCount) % 1) * Math.max(t, 0.001)
      const point = curve.getPointAt(cycle)
      dustPosition.setXYZ(i, point.x, point.y + 0.015, point.z)
    }
    dustPosition.needsUpdate = true
    dustMaterial.opacity = 0.4 * clamp01(t * 6)
  }

  let clock = 0
  let raf = 0
  let inView = false
  let lastTime = 0

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!inView || document.hidden) return

    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016
    lastTime = now
    const dt = Math.min(rawDt, 0.1)
    clock += Math.min(rawDt, 0.25)

    const progress = clamp01(options.getProgress())
    const print = printAmount(progress)
    updateCamera(progress, dt)

    reveal = THREE.MathUtils.damp(reveal, 1, 3.4, dt)
    activeAmount = THREE.MathUtils.damp(activeAmount, print, 4.5, dt)
    contourAmount = THREE.MathUtils.damp(contourAmount, print, 4.5, dt)

    terrainMaterial.uniforms.uTime.value = clock
    terrainMaterial.uniforms.uReveal.value = reveal
    terrainMaterial.uniforms.uActive.value = activeAmount
    terrainMaterial.uniforms.uContourBoost.value = contourAmount
    pathMaterial.uniforms.uReveal.value = reveal
    glowMaterial.uniforms.uReveal.value = reveal

    updatePath(clock, progress)
    renderer.render(scene, camera)
    project()
    container.dataset.ready = "true"
    container.dataset.drawCalls = String(renderer.info.render.calls)
  }

  const project = () => {
    const rect = container.getBoundingClientRect()
    const positions: MarkerScreen[] = []
    for (const point of markers) {
      ndc.copy(point).project(camera)
      positions.push({
        x: Math.round((ndc.x * 0.5 + 0.5) * rect.width),
        y: Math.round((-ndc.y * 0.5 + 0.5) * rect.height),
        visible:
          ndc.z > -1 &&
          ndc.z < 1 &&
          Math.abs(ndc.x) < 1.35 &&
          Math.abs(ndc.y) < 1.35,
      })
    }
    options.onMarkers(positions)
  }

  const viewObserver = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting)
      if (inView) {
        lastTime = 0
        startLoop()
      } else {
        stopLoop()
      }
    },
    { threshold: 0.05, rootMargin: "40px 0px" }
  )
  viewObserver.observe(container)

  const startLoop = () => {
    if (raf) return
    raf = requestAnimationFrame(frame)
  }
  const stopLoop = () => {
    if (!raf) return
    cancelAnimationFrame(raf)
    raf = 0
  }
  const handleVisibility = () => {
    if (document.hidden) stopLoop()
    else if (inView) {
      lastTime = 0
      startLoop()
    }
  }
  document.addEventListener("visibilitychange", handleVisibility)

  resize()
  startLoop()

  return () => {
    stopLoop()
    resizeObserver.disconnect()
    viewObserver.disconnect()
    document.removeEventListener("visibilitychange", handleVisibility)
    container.removeEventListener("pointermove", handlePointerMove)
    container.removeEventListener("pointerleave", handlePointerLeave)
    terrainGeometry.dispose()
    terrainMaterial.dispose()
    pathGeometry.dispose()
    pathMaterial.dispose()
    glowGeometry.dispose()
    glowMaterial.dispose()
    headGeometry.dispose()
    headMaterial.dispose()
    trailGeometry.dispose()
    for (const trail of trails) {
      ;(trail.material as Three.Material).dispose()
    }
    dustGeometry.dispose()
    dustMaterial.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}

export function WorkflowTerrain({
  progressRef,
  mode,
  onMarkers,
  onStatus,
}: {
  progressRef: React.MutableRefObject<number>
  mode: StaticMode
  onMarkers: (markers: MarkerScreen[]) => void
  onStatus: (status: TerrainStatus) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const markersRef = useRef(onMarkers)
  const statusRef = useRef(onStatus)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    markersRef.current = onMarkers
  }, [onMarkers])

  useEffect(() => {
    statusRef.current = onStatus
  }, [onStatus])

  useEffect(() => {
    if (mode === "static") {
      onStatus("fallback")
      return
    }

    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    let cancelled = false
    let dispose: (() => void) | undefined

    const init = async () => {
      try {
        const THREE = await import("three")
        if (cancelled) return
        dispose = createScene(THREE, canvas, container, {
          getProgress: () => progressRef.current,
          onMarkers: (markers) => markersRef.current(markers),
        })
        statusRef.current("webgl")
      } catch {
        if (cancelled) return
        setFailed(true)
        statusRef.current("fallback")
      }
    }

    const nearObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        nearObserver.disconnect()
        void init()
      },
      { rootMargin: "600px 0px" }
    )
    nearObserver.observe(container)

    return () => {
      cancelled = true
      nearObserver.disconnect()
      dispose?.()
    }
  }, [mode, progressRef])

  return (
    <div ref={containerRef} className="tr-flow-terrain">
      {mode === "static" || failed ? (
        <div className="tr-flow-fallback-static" aria-hidden="true">
          <TerrainFallbackSvg />
        </div>
      ) : (
        <>
          <div className="tr-flow-fallback" aria-hidden="true">
            <TerrainFallbackSvg />
          </div>
          <canvas ref={canvasRef} className="tr-flow-canvas" aria-hidden="true" />
        </>
      )}
      <div className="tr-flow-terrain-fade" aria-hidden="true" />
    </div>
  )
}

function TerrainFallbackSvg() {
  return (
    <svg viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="tr-flow-glow" cx="56%" cy="38%" r="34%">
          <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.32" />
          <stop offset="58%" stopColor="#7dd3fc" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tr-flow-edge" x1="0" x2="1">
          <stop offset="0%" stopColor="#000000" stopOpacity="1" />
          <stop offset="24%" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="900" height="700" fill="#000000" />
      {Array.from({ length: 22 }).map((_, index) => (
        <path
          key={`a-${index}`}
          d={`M -40 ${120 + index * 27} C 180 ${70 + index * 25}, 360 ${250 + index * 19}, 560 ${110 + index * 25} S 840 ${330 + index * 14}, 960 ${180 + index * 22}`}
          fill="none"
          stroke="#718392"
          strokeOpacity={0.12 + (index % 3) * 0.04}
          strokeWidth="1"
        />
      ))}
      {Array.from({ length: 16 }).map((_, index) => (
        <ellipse
          key={`b-${index}`}
          cx="505"
          cy="270"
          rx={28 + index * 14}
          ry={22 + index * 11}
          fill="none"
          stroke="#7dd3fc"
          strokeOpacity={0.04 + index * 0.009}
          strokeWidth="1"
          transform="rotate(-16 505 270)"
        />
      ))}
      <path
        d="M 120 600 C 240 560, 300 470, 410 430 S 545 360, 640 260"
        fill="none"
        stroke="#7dd3fc"
        strokeOpacity="0.5"
        strokeWidth="2"
        strokeDasharray="3 7"
      />
      <rect width="900" height="700" fill="url(#tr-flow-glow)" />
      <rect width="900" height="700" fill="url(#tr-flow-edge)" />
    </svg>
  )
}

