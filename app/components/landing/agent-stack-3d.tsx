import { useEffect, useRef, useState } from "react"
import type * as Three from "three"

export type AgentId = "orbit-core" | "trace-ai" | "sentinel" | "atlas"

export const AGENT_IDS: AgentId[] = [
  "orbit-core",
  "trace-ai",
  "sentinel",
  "atlas",
]

const LAYER_DELAYS = [0.1, 0.18, 0.26, 0.34]
const LAYER_SPACING = 0.66
const PLATE_WIDTH = 2
const PLATE_THICKNESS = 0.14
const BEVEL = 0.055
const ACTIVE_SHIFT = 0.12
const ACTIVE_FORWARD = 0.16
const ACTIVE_SCALE = 1.03
const VIEW_FILL = 0.84
const HOVER_LAMBDA = 9.5

type SceneOptions = {
  getActiveId: () => AgentId
  onHoverAgent: (id: AgentId) => void
}

function roundedRectShape(THREE: typeof Three, width: number, radius: number) {
  const shape = new THREE.Shape()
  const half = width / 2
  const r = radius

  shape.moveTo(-half + r, -half)
  shape.lineTo(half - r, -half)
  shape.absarc(half - r, -half + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(half, half - r)
  shape.absarc(half - r, half - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-half + r, half)
  shape.absarc(-half + r, half - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-half, -half + r)
  shape.absarc(-half + r, -half + r, r, Math.PI, Math.PI * 1.5, false)
  shape.closePath()

  return shape
}

function createPlateTexture(
  THREE: typeof Three,
  renderer: Three.WebGLRenderer,
  withRings: boolean
) {
  const size = 512
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")

  if (!ctx) return new THREE.CanvasTexture(canvas)

  ctx.fillStyle = "#eef0f2"
  ctx.fillRect(0, 0, size, size)

  let seed = withRings ? 1337 : 4242
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  // Fine grain keeps the graphite from reading as flat plastic.
  for (let i = 0; i < 9000; i++) {
    const alpha = random() * 0.05
    ctx.fillStyle =
      random() > 0.5
        ? `rgba(255,255,255,${alpha})`
        : `rgba(0,0,0,${alpha})`
    ctx.fillRect(random() * size, random() * size, 1, 1)
  }

  // Micro dot grid.
  ctx.fillStyle = "rgba(0,0,0,0.28)"
  const step = 32
  for (let y = 16; y < size; y += step) {
    for (let x = 16; x < size; x += step) {
      ctx.beginPath()
      ctx.arc(x, y, 1.3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Engraved border and machining lines.
  ctx.strokeStyle = "rgba(0,0,0,0.28)"
  ctx.lineWidth = 1.5
  ctx.strokeRect(42, 42, size - 84, size - 84)
  ctx.strokeStyle = "rgba(0,0,0,0.12)"
  ctx.lineWidth = 1
  ctx.strokeRect(58, 58, size - 116, size - 116)

  ctx.strokeStyle = "rgba(0,0,0,0.07)"
  ctx.lineWidth = 1
  for (let i = 86; i < 150; i += 8) {
    ctx.beginPath()
    ctx.moveTo(i, 30)
    ctx.lineTo(i, 40)
    ctx.moveTo(size - i, size - 40)
    ctx.lineTo(size - i, size - 30)
    ctx.stroke()
  }

  if (withRings) {
    ctx.save()
    ctx.translate(size / 2, size / 2)
    ctx.strokeStyle = "rgba(0,0,0,0.24)"
    ctx.lineWidth = 2
    for (const radius of [64, 104, 144, 184, 224]) {
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.strokeStyle = "rgba(0,0,0,0.18)"
    ctx.lineWidth = 1.5
    ctx.setLineDash([10, 8])
    ctx.beginPath()
    ctx.arc(0, 0, 164, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = "rgba(0,0,0,0.2)"
    ctx.beginPath()
    ctx.moveTo(-244, 0)
    ctx.lineTo(-30, 0)
    ctx.moveTo(30, 0)
    ctx.lineTo(244, 0)
    ctx.moveTo(0, -244)
    ctx.lineTo(0, -30)
    ctx.moveTo(0, 30)
    ctx.lineTo(0, 244)
    ctx.stroke()
    ctx.restore()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(0.5, 0.5)
  texture.offset.set(0.5, 0.5)
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  texture.needsUpdate = true

  return texture
}

function createRadialTexture(
  THREE: typeof Three,
  stops: Array<[number, string]>
) {
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext("2d")

  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 126)
    for (const [offset, color] of stops) {
      gradient.addColorStop(offset, color)
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 256)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

const TOP_Y = PLATE_THICKNESS / 2

type SharedAssets = {
  metal: Three.MeshStandardMaterial
  bright: Three.MeshStandardMaterial
  titanium: Three.MeshStandardMaterial
  dark: Three.MeshStandardMaterial
  trace: Three.MeshStandardMaterial
  contactMaterial: Three.MeshBasicMaterial
  contactGeometry: Three.PlaneGeometry
  unitBox: Three.BoxGeometry
}

type DetailContext = {
  topY: number
  shared: SharedAssets
  accent: Three.MeshStandardMaterial
  glowColor: Three.Color
  track: (resource: { dispose: () => void }) => void
  instanced: Three.InstancedMesh[]
}

type DetailHandle = {
  group: Three.Group
  update: (active: number, time: number, reduced: boolean, dt: number) => void
}

function roundedBoxGeometry(
  THREE: typeof Three,
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel: number
) {
  const w = Math.max(0.002, width - bevel * 2)
  const d = Math.max(0.002, depth - bevel * 2)
  const r = Math.min(radius, w / 2 - 0.001, d / 2 - 0.001)
  const hw = w / 2
  const hd = d / 2
  const shape = new THREE.Shape()

  shape.moveTo(-hw + r, -hd)
  shape.lineTo(hw - r, -hd)
  shape.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(hw, hd - r)
  shape.absarc(hw - r, hd - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-hw + r, hd)
  shape.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-hw, -hd + r)
  shape.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false)
  shape.closePath()

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, height - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
    steps: 1,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.center()
  geometry.computeVertexNormals()
  return geometry
}

function shieldGeometry(
  THREE: typeof Three,
  width: number,
  height: number,
  depth: number,
  bevel: number
) {
  const w = width / 2
  const h = height / 2
  const shape = new THREE.Shape()

  shape.moveTo(-w, h)
  shape.lineTo(w, h)
  shape.lineTo(w, -h * 0.12)
  shape.quadraticCurveTo(w, -h * 0.68, 0, -h)
  shape.quadraticCurveTo(-w, -h * 0.68, -w, -h * 0.12)
  shape.closePath()

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
    steps: 1,
  })
  geometry.center()
  geometry.computeVertexNormals()
  return geometry
}

function loopPulse(time: number, phase: number, width: number) {
  let d = (time - phase) % 1
  if (d < 0) d += 1
  if (d > 0.5) d -= 1
  return Math.exp(-(d * d) / (width * width))
}

function makeGlowMaterial(THREE: typeof Three) {
  return new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
}

function addContactShadow(
  THREE: typeof Three,
  parent: Three.Group,
  ctx: DetailContext,
  x: number,
  z: number,
  sx: number,
  sz: number
) {
  const mesh = new THREE.Mesh(ctx.shared.contactGeometry, ctx.shared.contactMaterial)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, ctx.topY + 0.003, z)
  mesh.scale.set(sx, sz, 1)
  mesh.renderOrder = 1
  parent.add(mesh)
}

function buildOrbitDetails(THREE: typeof Three, ctx: DetailContext): DetailHandle {
  const group = new THREE.Group()
  const top = ctx.topY
  const glowMat = makeGlowMaterial(THREE)
  ctx.track(glowMat)

  addContactShadow(THREE, group, ctx, 0, 0, 1.05, 1.05)

  const addTorus = (
    radius: number,
    tube: number,
    y: number,
    material: Three.Material,
    segments = 72
  ) => {
    const geometry = new THREE.TorusGeometry(radius, tube, 8, segments)
    geometry.rotateX(Math.PI / 2)
    ctx.track(geometry)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.y = y
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  // Two recessed rings sit at different heights, the outer one engraved deeper.
  addTorus(0.74, 0.016, top + 0.022, ctx.shared.metal)
  addTorus(0.52, 0.03, top + 0.052, ctx.shared.titanium)

  const trackGeometry = new THREE.TorusGeometry(1, 0.009, 6, 96)
  trackGeometry.rotateX(Math.PI / 2)
  ctx.track(trackGeometry)
  const orbitTrack = new THREE.Mesh(trackGeometry, ctx.shared.bright)
  orbitTrack.scale.set(0.84, 1, 0.6)
  orbitTrack.position.y = top + 0.03
  group.add(orbitTrack)

  const sensorBaseGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.05, 32)
  ctx.track(sensorBaseGeo)
  const sensorBase = new THREE.Mesh(sensorBaseGeo, ctx.shared.titanium)
  sensorBase.position.y = top + 0.025
  sensorBase.castShadow = true
  sensorBase.receiveShadow = true
  group.add(sensorBase)

  const sensorMidGeo = new THREE.CylinderGeometry(0.13, 0.145, 0.07, 28)
  ctx.track(sensorMidGeo)
  const sensorMid = new THREE.Mesh(sensorMidGeo, ctx.shared.metal)
  sensorMid.position.y = top + 0.085
  sensorMid.castShadow = true
  group.add(sensorMid)

  const sensorCoreGeo = new THREE.CylinderGeometry(0.08, 0.085, 0.035, 24)
  ctx.track(sensorCoreGeo)
  const sensorCore = new THREE.Mesh(sensorCoreGeo, ctx.accent)
  sensorCore.position.y = top + 0.1375
  group.add(sensorCore)

  addTorus(0.105, 0.012, top + 0.128, ctx.shared.bright, 32)

  const tickGeo = ctx.shared.unitBox
  const ticks = new THREE.InstancedMesh(tickGeo, ctx.shared.metal, 48)
  ticks.frustumCulled = false
  const dummy = new THREE.Object3D()
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2
    const long = i % 4 === 0
    dummy.position.set(Math.cos(angle) * 0.63, top + 0.014, Math.sin(angle) * 0.63)
    dummy.rotation.set(0, Math.PI / 2 - angle, 0)
    dummy.scale.set(0.014, 0.01, long ? 0.095 : 0.06)
    dummy.updateMatrix()
    ticks.setMatrixAt(i, dummy.matrix)
  }
  ticks.instanceMatrix.needsUpdate = true
  group.add(ticks)
  ctx.instanced.push(ticks)

  const sphereGeo = new THREE.SphereGeometry(0.05, 16, 12)
  ctx.track(sphereGeo)
  const sphereAngles = [0.35, 1.85, 3.25, 4.65]
  const spheres = sphereAngles.map((angle) => {
    const sphere = new THREE.Mesh(sphereGeo, ctx.shared.bright)
    sphere.position.set(Math.cos(angle) * 0.84, top + 0.075, Math.sin(angle) * 0.6)
    sphere.castShadow = true
    group.add(sphere)
    return sphere
  })

  // Radar sweep wedge; kept separate from the static ring geometry.
  const sweepGeometry = new THREE.RingGeometry(0.52, 0.74, 28, 1, 0, Math.PI * 0.58)
  sweepGeometry.rotateX(-Math.PI / 2)
  ctx.track(sweepGeometry)
  const sweepMaterial = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  ctx.track(sweepMaterial)
  const sweepPivot = new THREE.Group()
  sweepPivot.position.y = top + 0.018
  const sweep = new THREE.Mesh(sweepGeometry, sweepMaterial)
  sweepPivot.add(sweep)
  group.add(sweepPivot)

  let orbitAngle = 0

  return {
    group,
    update(active, time, reduced, dt) {
      if (!reduced) orbitAngle += dt * active * 1.15
      spheres.forEach((sphere, index) => {
        const angle = sphereAngles[index] + orbitAngle
        sphere.position.x = Math.cos(angle) * 0.84
        sphere.position.z = Math.sin(angle) * 0.6
      })
      sweepPivot.rotation.y = 0.5 - orbitAngle * 1.8
      sweepMaterial.opacity = reduced
        ? active * 0.14
        : active * (0.27 + 0.05 * Math.sin(time * 2))
      ctx.accent.emissiveIntensity = active * (reduced ? 0.85 : 0.8 + 0.25 * Math.sin(time * 3.2))
    },
  }
}

function buildTraceDetails(THREE: typeof Three, ctx: DetailContext): DetailHandle {
  const group = new THREE.Group()
  const top = ctx.topY
  const px = 0.28
  const pz = 0.28
  const paths: Array<Array<[number, number]>> = [
    [[0.82, 0.66], [0.7, 0.66], [0.62, 0.58], [0.62, 0.42], [0.59, 0.39]],
    [[0.56, 0.82], [0.56, 0.72], [0.46, 0.62], [0.38, 0.62], [0.38, 0.59]],
    [[-0.8, 0.34], [-0.7, 0.34], [-0.6, 0.44], [-0.34, 0.44], [-0.24, 0.34], [-0.03, 0.34]],
    [[-0.78, 0.66], [-0.66, 0.66], [-0.56, 0.56], [-0.56, 0.5], [-0.5, 0.44], [-0.34, 0.44]],
    [[-0.78, 0.04], [-0.62, 0.04], [-0.5, 0.16], [-0.26, 0.16], [-0.16, 0.26], [-0.03, 0.26]],
    [[-0.1, -0.8], [-0.1, -0.66], [0.02, -0.54], [0.02, -0.34], [0.12, -0.24], [0.12, -0.03]],
    [[0.62, -0.78], [0.62, -0.66], [0.5, -0.54], [0.5, -0.38], [0.4, -0.28], [0.4, -0.03]],
    [[0.82, -0.1], [0.7, -0.1], [0.62, -0.02], [0.62, 0.08], [0.59, 0.12]],
    [[-0.52, 0.82], [-0.52, 0.74], [-0.42, 0.64], [-0.42, 0.54], [-0.32, 0.44]],
    [[0.8, 0.46], [0.72, 0.46], [0.66, 0.4], [0.66, 0.36], [0.59, 0.36]],
  ]

  type Segment = {
    x: number
    z: number
    len: number
    ry: number
    t: number
    path: number
  }
  const segments: Segment[] = []
  const terminals: Array<{ x: number; z: number }> = []

  paths.forEach((points, pathIndex) => {
    terminals.push({ x: points[0][0], z: points[0][1] })
    const lengths: number[] = []
    let total = 0
    for (let i = 1; i < points.length; i++) {
      const dx = points[i][0] - points[i - 1][0]
      const dz = points[i][1] - points[i - 1][1]
      const len = Math.hypot(dx, dz)
      lengths.push(len)
      total += len
    }
    let cumulative = 0
    for (let i = 1; i < points.length; i++) {
      const dx = points[i][0] - points[i - 1][0]
      const dz = points[i][1] - points[i - 1][1]
      const len = lengths[i - 1]
      cumulative += len
      segments.push({
        x: (points[i][0] + points[i - 1][0]) / 2,
        z: (points[i][1] + points[i - 1][1]) / 2,
        len,
        ry: -Math.atan2(dz, dx),
        t: cumulative / total,
        path: pathIndex,
      })
    }
  })

  addContactShadow(THREE, group, ctx, px, pz, 1.05, 1.05)

  const bodyGeo = roundedBoxGeometry(THREE, 0.6, 0.085, 0.6, 0.075, 0.018)
  ctx.track(bodyGeo)
  const body = new THREE.Mesh(bodyGeo, ctx.shared.titanium)
  body.position.set(px, top + 0.0425, pz)
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const dieGeo = roundedBoxGeometry(THREE, 0.32, 0.03, 0.32, 0.05, 0.008)
  ctx.track(dieGeo)
  const die = new THREE.Mesh(dieGeo, ctx.accent)
  die.position.set(px, top + 0.1, pz)
  die.castShadow = true
  group.add(die)

  const pinGeo = new THREE.BoxGeometry(1, 1, 1)
  ctx.track(pinGeo)
  const pins = new THREE.InstancedMesh(pinGeo, ctx.shared.bright, 36)
  pins.frustumCulled = false
  const dummy = new THREE.Object3D()
  let pinIndex = 0
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 9; i++) {
      const offset = (i - 4) * 0.058
      const horizontal = side < 2
      const sign = side % 2 === 0 ? 1 : -1
      dummy.position.set(
        px + (horizontal ? sign * 0.325 : offset),
        top + 0.034,
        pz + (horizontal ? offset : sign * 0.325)
      )
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(horizontal ? 0.06 : 0.022, 0.028, horizontal ? 0.022 : 0.06)
      dummy.updateMatrix()
      pins.setMatrixAt(pinIndex++, dummy.matrix)
    }
  }
  pins.instanceMatrix.needsUpdate = true
  pins.castShadow = true
  group.add(pins)
  ctx.instanced.push(pins)

  const baseGeo = new THREE.BoxGeometry(1, 1, 1)
  ctx.track(baseGeo)
  const baseTraces = new THREE.InstancedMesh(baseGeo, ctx.shared.trace, segments.length)
  baseTraces.frustumCulled = false
  const glowMat = makeGlowMaterial(THREE)
  ctx.track(glowMat)
  const glowTraces = new THREE.InstancedMesh(baseGeo, glowMat, segments.length)
  glowTraces.frustumCulled = false
  segments.forEach((segment, index) => {
    dummy.rotation.set(0, segment.ry, 0)
    dummy.position.set(segment.x, top + 0.012, segment.z)
    dummy.scale.set(segment.len + 0.006, 0.012, 0.03)
    dummy.updateMatrix()
    baseTraces.setMatrixAt(index, dummy.matrix)
    dummy.position.y = top + 0.026
    dummy.scale.set(segment.len + 0.006, 0.006, 0.036)
    dummy.updateMatrix()
    glowTraces.setMatrixAt(index, dummy.matrix)
    glowTraces.setColorAt(index, ctx.glowColor.clone().multiplyScalar(0))
  })
  baseTraces.instanceMatrix.needsUpdate = true
  glowTraces.instanceMatrix.needsUpdate = true
  group.add(baseTraces, glowTraces)
  ctx.instanced.push(baseTraces, glowTraces)

  const terminalGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.018, 16)
  ctx.track(terminalGeo)
  const terminalBase = new THREE.InstancedMesh(terminalGeo, ctx.shared.bright, terminals.length)
  terminalBase.frustumCulled = false
  const terminalGlowGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16)
  ctx.track(terminalGlowGeo)
  const terminalGlow = new THREE.InstancedMesh(terminalGlowGeo, glowMat, terminals.length)
  terminalGlow.frustumCulled = false
  terminals.forEach((terminal, index) => {
    dummy.rotation.set(0, 0, 0)
    dummy.position.set(terminal.x, top + 0.02, terminal.z)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    terminalBase.setMatrixAt(index, dummy.matrix)
    dummy.position.y = top + 0.033
    dummy.updateMatrix()
    terminalGlow.setMatrixAt(index, dummy.matrix)
    terminalGlow.setColorAt(index, ctx.glowColor.clone().multiplyScalar(0))
  })
  terminalBase.instanceMatrix.needsUpdate = true
  terminalGlow.instanceMatrix.needsUpdate = true
  group.add(terminalBase, terminalGlow)
  ctx.instanced.push(terminalBase, terminalGlow)

  const capGeo = roundedBoxGeometry(THREE, 0.1, 0.04, 0.05, 0.012, 0.008)
  ctx.track(capGeo)
  const miniComponents: Array<[number, number, number]> = [
    [-0.72, 0.5, 0.2],
    [-0.64, 0.8, -0.3],
    [0.72, 0.16, 0.4],
    [0.68, -0.34, 1.1],
    [-0.22, -0.64, 0.1],
    [0.22, -0.72, -0.5],
  ]
  miniComponents.forEach(([x, z, rotation], index) => {
    const cap = new THREE.Mesh(
      capGeo,
      index % 2 === 0 ? ctx.shared.dark : ctx.shared.titanium
    )
    cap.position.set(x, top + 0.02, z)
    cap.rotation.y = rotation
    cap.castShadow = true
    group.add(cap)
  })

  const tmpColor = new THREE.Color()
  let lit = false

  return {
    group,
    update(active, time, reduced) {
      ctx.accent.emissiveIntensity =
        active * (reduced ? 0.8 : 0.72 + 0.2 * Math.sin(time * 2.6))
      if (active < 0.002 && !lit) return
      lit = active >= 0.002
      const cycle = time / 2.6
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i]
        const sequential = loopPulse(cycle * 0.85, (segment.path / paths.length) * 0.62, 0.16)
        const phase = (((cycle / 1.55 + segment.path * 0.11) % 1) + 1) % 1
        const pulse = reduced
          ? 0
          : Math.exp(-Math.pow((segment.t - phase) / 0.14, 2))
        const intensity = reduced
          ? segment.path % 2 === 0
            ? 0.32
            : 0.12
          : 0.06 + 0.2 * sequential + 0.95 * pulse
        glowTraces.setColorAt(
          i,
          tmpColor.copy(ctx.glowColor).multiplyScalar(active * intensity)
        )
      }
      if (glowTraces.instanceColor) glowTraces.instanceColor.needsUpdate = true
      for (let i = 0; i < terminals.length; i++) {
        const phase = (((cycle / 1.55 + i * 0.11) % 1) + 1) % 1
        const arrival = reduced ? 0.3 : loopPulse(phase, 0.97, 0.08)
        terminalGlow.setColorAt(
          i,
          tmpColor.copy(ctx.glowColor).multiplyScalar(active * (0.1 + arrival))
        )
      }
      if (terminalGlow.instanceColor) terminalGlow.instanceColor.needsUpdate = true
    },
  }
}

function buildSentinelDetails(THREE: typeof Three, ctx: DetailContext): DetailHandle {
  const group = new THREE.Group()
  const top = ctx.topY
  addContactShadow(THREE, group, ctx, 0.36, 0.36, 0.5, 0.42)

  const hexRadius = 0.09
  const dx = 1.5 * hexRadius
  const dz = Math.sqrt(3) * hexRadius
  const cells: Array<{ x: number; z: number }> = []
  for (let column = 0; column < 11; column++) {
    for (let row = 0; row < 10; row++) {
      const x = -0.78 + column * dx
      const z = -0.78 + row * dz + (column % 2 === 1 ? dz / 2 : 0)
      if (Math.abs(x) > 0.82 || Math.abs(z) > 0.82) continue
      if (
        Math.abs(x) > 0.78 &&
        Math.abs(z) > 0.78 &&
        Math.hypot(Math.abs(x) - 0.78, Math.abs(z) - 0.78) > 0.18
      ) {
        continue
      }
      cells.push({ x, z })
    }
  }

  const hexGeo = new THREE.CylinderGeometry(hexRadius - 0.008, hexRadius - 0.008, 0.026, 6)
  hexGeo.rotateY(Math.PI / 2)
  ctx.track(hexGeo)
  const hexBase = new THREE.InstancedMesh(hexGeo, ctx.shared.titanium, cells.length)
  hexBase.frustumCulled = false
  const hexGlowGeo = new THREE.CylinderGeometry(hexRadius - 0.014, hexRadius - 0.014, 0.012, 6)
  hexGlowGeo.rotateY(Math.PI / 2)
  ctx.track(hexGlowGeo)
  const glowMat = makeGlowMaterial(THREE)
  ctx.track(glowMat)
  const hexGlow = new THREE.InstancedMesh(hexGlowGeo, glowMat, cells.length)
  hexGlow.frustumCulled = false
  const dummy = new THREE.Object3D()
  cells.forEach((cell, index) => {
    dummy.rotation.set(0, 0, 0)
    dummy.position.set(cell.x, top + 0.013, cell.z)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    hexBase.setMatrixAt(index, dummy.matrix)
    dummy.position.y = top + 0.033
    dummy.updateMatrix()
    hexGlow.setMatrixAt(index, dummy.matrix)
    hexGlow.setColorAt(index, ctx.glowColor.clone().multiplyScalar(0))
  })
  hexBase.instanceMatrix.needsUpdate = true
  hexGlow.instanceMatrix.needsUpdate = true
  hexBase.castShadow = true
  group.add(hexBase, hexGlow)
  ctx.instanced.push(hexBase, hexGlow)

  const sequence = new Array<number>(cells.length).fill(-1)
  cells
    .map((cell, index) => ({ index, distance: Math.hypot(cell.x - 0.36, cell.z - 0.36) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 7)
    .forEach((entry, order) => {
      sequence[entry.index] = order
    })

  const frameGeo = roundedBoxGeometry(THREE, 1.72, 0.055, 0.07, 0.025, 0.012)
  ctx.track(frameGeo)
  const verticalFrameGeo = roundedBoxGeometry(THREE, 0.07, 0.055, 1.72, 0.025, 0.012)
  ctx.track(verticalFrameGeo)
  const horizontalFrames = [-0.855, 0.855].map((z) => {
    const bar = new THREE.Mesh(frameGeo, ctx.shared.metal)
    bar.position.set(0, top + 0.028, z)
    bar.castShadow = true
    bar.receiveShadow = true
    group.add(bar)
    return bar
  })
  const verticalFrames = [-0.855, 0.855].map((x) => {
    const bar = new THREE.Mesh(verticalFrameGeo, ctx.shared.metal)
    bar.position.set(x, top + 0.028, 0)
    bar.castShadow = true
    bar.receiveShadow = true
    group.add(bar)
    return bar
  })
  void horizontalFrames
  void verticalFrames

  const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12)
  ctx.track(boltGeo)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bolt = new THREE.Mesh(boltGeo, ctx.shared.bright)
      bolt.position.set(sx * 0.77, top + 0.06, sz * 0.77)
      bolt.castShadow = true
      group.add(bolt)
    }
  }

  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0.36, top + 0.19, 0.36)
  shieldGroup.rotation.y = Math.PI / 4
  const outerGeo = shieldGeometry(THREE, 0.27, 0.36, 0.055, 0.012)
  ctx.track(outerGeo)
  const outerShield = new THREE.Mesh(outerGeo, ctx.shared.titanium)
  outerShield.castShadow = true
  outerShield.receiveShadow = true
  shieldGroup.add(outerShield)
  const innerGeo = shieldGeometry(THREE, 0.175, 0.24, 0.03, 0.008)
  ctx.track(innerGeo)
  const innerShield = new THREE.Mesh(innerGeo, ctx.accent)
  innerShield.position.z = 0.045
  innerShield.castShadow = true
  shieldGroup.add(innerShield)
  group.add(shieldGroup)

  const tmpColor = new THREE.Color()
  let lit = false

  return {
    group,
    update(active, time, reduced) {
      ctx.accent.emissiveIntensity =
        active * (reduced ? 0.6 : 0.55 + 0.22 * Math.sin(time * 2.2))
      if (active < 0.002 && !lit) return
      lit = active >= 0.002
      for (let i = 0; i < cells.length; i++) {
        const scan = loopPulse(time / 3.4, ((cells[i].x + cells[i].z + 1.64) / 3.28) * 0.82, 0.085)
        const order = sequence[i]
        const sequential =
          order >= 0 && !reduced ? loopPulse(time / 2.6, order / 7, 0.06) : 0
        const intensity = reduced
          ? (i % 5 === 0 ? 0.3 : 0)
          : 0.04 + 0.28 * scan + 0.95 * sequential
        hexGlow.setColorAt(
          i,
          tmpColor.copy(ctx.glowColor).multiplyScalar(active * intensity)
        )
      }
      if (hexGlow.instanceColor) hexGlow.instanceColor.needsUpdate = true
    },
  }
}

function buildAtlasDetails(THREE: typeof Three, ctx: DetailContext): DetailHandle {
  const group = new THREE.Group()
  const top = ctx.topY
  const cx = 0.34
  const cz = 0.34
  addContactShadow(THREE, group, ctx, cx, cz, 0.72, 0.72)

  const hubBaseGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.07, 32)
  ctx.track(hubBaseGeo)
  const hubBase = new THREE.Mesh(hubBaseGeo, ctx.shared.dark)
  hubBase.position.set(cx, top + 0.035, cz)
  hubBase.castShadow = true
  hubBase.receiveShadow = true
  group.add(hubBase)

  const hubMidGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.06, 28)
  ctx.track(hubMidGeo)
  const hubMid = new THREE.Mesh(hubMidGeo, ctx.shared.titanium)
  hubMid.position.set(cx, top + 0.1, cz)
  hubMid.castShadow = true
  group.add(hubMid)

  const hubCoreGeo = new THREE.CylinderGeometry(0.09, 0.095, 0.028, 24)
  ctx.track(hubCoreGeo)
  const hubCore = new THREE.Mesh(hubCoreGeo, ctx.accent)
  hubCore.position.set(cx, top + 0.144, cz)
  group.add(hubCore)

  const hubRingGeo = new THREE.TorusGeometry(0.15, 0.012, 6, 32)
  hubRingGeo.rotateX(Math.PI / 2)
  ctx.track(hubRingGeo)
  const hubRing = new THREE.Mesh(hubRingGeo, ctx.shared.bright)
  hubRing.position.set(cx, top + 0.132, cz)
  group.add(hubRing)

  const nodeAngles = [0.2, 0.95, 1.75, 2.55, 3.35, 4.1, 4.9, 5.65]
  const nodes = nodeAngles.map((angle) => ({
    x: cx + Math.cos(angle) * 0.46,
    z: cz + Math.sin(angle) * 0.46,
    dx: Math.cos(angle),
    dz: Math.sin(angle),
  }))

  const nodeGeo = new THREE.CylinderGeometry(0.07, 0.075, 0.045, 20)
  ctx.track(nodeGeo)
  const nodeBase = new THREE.InstancedMesh(nodeGeo, ctx.shared.metal, nodes.length)
  nodeBase.frustumCulled = false
  const ringGeo = new THREE.TorusGeometry(0.088, 0.012, 6, 24)
  ringGeo.rotateX(Math.PI / 2)
  ctx.track(ringGeo)
  const nodeRings = new THREE.InstancedMesh(ringGeo, ctx.shared.bright, nodes.length)
  nodeRings.frustumCulled = false
  const nodeGlowGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.014, 16)
  ctx.track(nodeGlowGeo)
  const glowMat = makeGlowMaterial(THREE)
  ctx.track(glowMat)
  const nodeGlow = new THREE.InstancedMesh(nodeGlowGeo, glowMat, nodes.length)
  nodeGlow.frustumCulled = false
  const dummy = new THREE.Object3D()
  nodes.forEach((node, index) => {
    dummy.rotation.set(0, 0, 0)
    dummy.position.set(node.x, top + 0.0225, node.z)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    nodeBase.setMatrixAt(index, dummy.matrix)
    dummy.position.y = top + 0.014
    dummy.updateMatrix()
    nodeRings.setMatrixAt(index, dummy.matrix)
    dummy.position.y = top + 0.052
    dummy.updateMatrix()
    nodeGlow.setMatrixAt(index, dummy.matrix)
    nodeGlow.setColorAt(index, ctx.glowColor.clone().multiplyScalar(0))
  })
  nodeBase.instanceMatrix.needsUpdate = true
  nodeRings.instanceMatrix.needsUpdate = true
  nodeGlow.instanceMatrix.needsUpdate = true
  nodeBase.castShadow = true
  group.add(nodeBase, nodeRings, nodeGlow)
  ctx.instanced.push(nodeBase, nodeRings, nodeGlow)

  type Segment = { x: number; z: number; len: number; ry: number; t: number; node: number }
  const segments: Segment[] = []
  nodes.forEach((node, nodeIndex) => {
    const perpX = -node.dz
    const perpZ = node.dx
    const points: Array<[number, number]> = [
      [cx + node.dx * 0.2, cz + node.dz * 0.2],
      [cx + node.dx * 0.28 + perpX * 0.065, cz + node.dz * 0.28 + perpZ * 0.065],
      [cx + node.dx * 0.32, cz + node.dz * 0.32],
      [node.x - node.dx * 0.1, node.z - node.dz * 0.1],
    ]
    const lengths: number[] = []
    let total = 0
    for (let i = 1; i < points.length; i++) {
      const len = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
      lengths.push(len)
      total += len
    }
    let cumulative = 0
    for (let i = 1; i < points.length; i++) {
      const dxs = points[i][0] - points[i - 1][0]
      const dzs = points[i][1] - points[i - 1][1]
      cumulative += lengths[i - 1]
      segments.push({
        x: (points[i][0] + points[i - 1][0]) / 2,
        z: (points[i][1] + points[i - 1][1]) / 2,
        len: lengths[i - 1],
        ry: -Math.atan2(dzs, dxs),
        t: cumulative / total,
        node: nodeIndex,
      })
    }
  })

  const traceGeo = new THREE.BoxGeometry(1, 1, 1)
  ctx.track(traceGeo)
  const baseTraces = new THREE.InstancedMesh(traceGeo, ctx.shared.trace, segments.length)
  baseTraces.frustumCulled = false
  const glowTraces = new THREE.InstancedMesh(traceGeo, glowMat, segments.length)
  glowTraces.frustumCulled = false
  segments.forEach((segment, index) => {
    dummy.rotation.set(0, segment.ry, 0)
    dummy.position.set(segment.x, top + 0.012, segment.z)
    dummy.scale.set(segment.len + 0.006, 0.012, 0.032)
    dummy.updateMatrix()
    baseTraces.setMatrixAt(index, dummy.matrix)
    dummy.position.y = top + 0.026
    dummy.scale.set(segment.len + 0.006, 0.006, 0.038)
    dummy.updateMatrix()
    glowTraces.setMatrixAt(index, dummy.matrix)
    glowTraces.setColorAt(index, ctx.glowColor.clone().multiplyScalar(0))
  })
  baseTraces.instanceMatrix.needsUpdate = true
  glowTraces.instanceMatrix.needsUpdate = true
  group.add(baseTraces, glowTraces)
  ctx.instanced.push(baseTraces, glowTraces)

  const tmpColor = new THREE.Color()
  let lit = false

  return {
    group,
    update(active, time, reduced) {
      ctx.accent.emissiveIntensity =
        active * (reduced ? 0.75 : 0.65 + 0.2 * Math.sin(time * 2.6))
      if (active < 0.002 && !lit) return
      lit = active >= 0.002
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i]
        const phase =
          (((time / 2.4 - segment.node * 0.085) % 1) + 1) % 1
        const pulse = reduced ? 0 : Math.exp(-Math.pow((segment.t - phase) / 0.15, 2))
        const intensity = reduced ? (segment.t < 0.5 ? 0.2 : 0.05) : 0.05 + 0.95 * pulse
        glowTraces.setColorAt(
          i,
          tmpColor.copy(ctx.glowColor).multiplyScalar(active * intensity)
        )
      }
      if (glowTraces.instanceColor) glowTraces.instanceColor.needsUpdate = true
      for (let i = 0; i < nodes.length; i++) {
        const phase = (((time / 2.4 - i * 0.085) % 1) + 1) % 1
        const arrival = reduced ? 0.45 : loopPulse(phase, 0.94, 0.075)
        nodeGlow.setColorAt(
          i,
          tmpColor.copy(ctx.glowColor).multiplyScalar(active * (0.05 + arrival))
        )
      }
      if (nodeGlow.instanceColor) nodeGlow.instanceColor.needsUpdate = true
    },
  }
}

function createScene(
  THREE: typeof Three,
  canvas: HTMLCanvasElement,
  container: HTMLDivElement,
  options: SceneOptions
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
  const azimuth = Math.PI / 4
  const elevation = THREE.MathUtils.degToRad(28)
  const distance = 12

  camera.position.set(
    Math.cos(elevation) * Math.sin(azimuth) * distance,
    Math.sin(elevation) * distance,
    Math.cos(elevation) * Math.cos(azimuth) * distance
  )
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()

  const cameraDir = camera.position.clone().normalize()
  const screenRight = new THREE.Vector3(1, 0, 0)
    .applyQuaternion(camera.quaternion)
    .normalize()

  scene.add(new THREE.HemisphereLight(0xf2f2f2, 0x08090b, 0.45))

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1)
  keyLight.position.set(-4.5, 8, 5)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -4
  keyLight.shadow.camera.right = 4
  keyLight.shadow.camera.top = 4
  keyLight.shadow.camera.bottom = -4
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 25
  keyLight.shadow.bias = -0.0004
  keyLight.shadow.normalBias = 0.025
  keyLight.shadow.radius = 3
  scene.add(keyLight)

  const fillLight = new THREE.DirectionalLight(0xd9d9d9, 0.85)
  fillLight.position.set(5, 3.5, 6)
  scene.add(fillLight)

  const rimLight = new THREE.DirectionalLight(0xcfe2ee, 1.25)
  rimLight.position.set(-2, 5, -7)
  scene.add(rimLight)

  const root = new THREE.Group()
  const floatGroup = new THREE.Group()
  root.add(floatGroup)
  scene.add(root)

  const shape = roundedRectShape(
    THREE,
    PLATE_WIDTH - BEVEL * 2,
    0.22
  )
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: PLATE_THICKNESS - BEVEL * 2,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 4,
    curveSegments: 16,
    steps: 1,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.center()
  geometry.computeVertexNormals()

  const baseTexture = createPlateTexture(THREE, renderer, false)
  const ringTexture = createPlateTexture(THREE, renderer, true)

  const extraDisposables: Array<{ dispose: () => void }> = []
  const instancedMeshes: Three.InstancedMesh[] = []
  const track = (resource: { dispose: () => void }) => {
    extraDisposables.push(resource)
  }
  const glowColor = new THREE.Color("#7dd3fc")
  const contactTexture = createRadialTexture(THREE, [
    [0, "rgba(0,0,0,0.62)"],
    [0.55, "rgba(0,0,0,0.3)"],
    [1, "rgba(0,0,0,0)"],
  ])
  const contactGeometry = new THREE.PlaneGeometry(1, 1)
  const unitBox = new THREE.BoxGeometry(1, 1, 1)
  track(contactTexture)
  track(contactGeometry)
  track(unitBox)
  const shared: SharedAssets = {
    metal: new THREE.MeshStandardMaterial({
      color: "#7a828c",
      metalness: 0.88,
      roughness: 0.3,
    }),
    bright: new THREE.MeshStandardMaterial({
      color: "#b7bfc8",
      metalness: 0.92,
      roughness: 0.22,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: "#2b3138",
      metalness: 0.8,
      roughness: 0.42,
    }),
    dark: new THREE.MeshStandardMaterial({
      color: "#0e1115",
      metalness: 0.62,
      roughness: 0.52,
    }),
    trace: new THREE.MeshStandardMaterial({
      color: "#4b5560",
      metalness: 0.85,
      roughness: 0.34,
    }),
    contactMaterial: new THREE.MeshBasicMaterial({
      map: contactTexture,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
    contactGeometry,
    unitBox,
  }
  track(shared.metal)
  track(shared.bright)
  track(shared.titanium)
  track(shared.dark)
  track(shared.trace)
  track(shared.contactMaterial)

  const builders = [
    buildOrbitDetails,
    buildTraceDetails,
    buildSentinelDetails,
    buildAtlasDetails,
  ]

  const inactiveTop = new THREE.Color("#191c21")
  const activeTop = new THREE.Color("#3f84a6")
  const traceActiveTop = new THREE.Color("#123d57")
  const inactiveSide = new THREE.Color("#0b0d10")
  const activeEdge = new THREE.Color("#a5e4ff")

  const totalHeight = (AGENT_IDS.length - 1) * LAYER_SPACING
  const groundY = -(totalHeight / 2) - PLATE_THICKNESS / 2 - 0.14

  type Layer = {
    id: AgentId
    mesh: Three.Mesh<Three.BufferGeometry, Three.Material[]>
    top: Three.MeshPhysicalMaterial
    side: Three.MeshStandardMaterial
    details: DetailHandle
    activeColor: Three.Color
    baseY: number
    active: number
    bounce: number
    delay: number
  }

  const layers: Layer[] = []
  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  })
  const hitMeshes: Three.Mesh[] = []

  AGENT_IDS.forEach((id, index) => {
    const baseY = totalHeight / 2 - index * LAYER_SPACING
    const top = new THREE.MeshPhysicalMaterial({
      map: index === 0 ? ringTexture : baseTexture,
      color: inactiveTop.clone(),
      roughness: 0.55,
      metalness: 0.5,
      clearcoat: 0.28,
      clearcoatRoughness: 0.5,
      emissive: activeTop.clone(),
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0,
    })
    const side = new THREE.MeshStandardMaterial({
      color: inactiveSide.clone(),
      roughness: 0.48,
      metalness: 0.62,
      emissive: activeEdge.clone(),
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0,
    })

    const mesh = new THREE.Mesh(geometry, [top, side])
    mesh.position.set(0, baseY, 0)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.visible = false
    floatGroup.add(mesh)

    const accent = new THREE.MeshStandardMaterial({
      color: "#17394b",
      emissive: glowColor.clone(),
      emissiveIntensity: 0,
      roughness: 0.28,
      metalness: 0.35,
    })
    track(accent)
    const details = builders[index](THREE, {
      topY: TOP_Y,
      shared,
      accent,
      glowColor,
      track,
      instanced: instancedMeshes,
    })
    mesh.add(details.group)

    layers.push({
      id,
      mesh,
      top,
      side,
      details,
      activeColor: id === "trace-ai" ? traceActiveTop : activeTop,
      baseY,
      active: 0,
      bounce: 0,
      delay: LAYER_DELAYS[index],
    })

    const hit = new THREE.Mesh(geometry, hitMaterial)
    hit.position.set(0, baseY, 0)
    // Slightly oversized and static so the active layer's motion never uncovers its hit area.
    hit.scale.set(1.16, 1, 1.16)
    hit.userData.agentId = id
    floatGroup.add(hit)
    hitMeshes.push(hit)
  })

  const shadowTexture = createRadialTexture(THREE, [
    [0, "rgba(0,0,0,0.6)"],
    [0.55, "rgba(0,0,0,0.28)"],
    [1, "rgba(0,0,0,0)"],
  ])
  const softShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  )
  softShadow.rotation.x = -Math.PI / 2
  softShadow.position.y = groundY
  scene.add(softShadow)

  const groundShadowMaterial = new THREE.ShadowMaterial({
    opacity: 0,
    transparent: true,
  })
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    groundShadowMaterial
  )
  groundShadow.rotation.x = -Math.PI / 2
  groundShadow.position.y = groundY + 0.002
  groundShadow.receiveShadow = true
  scene.add(groundShadow)

  const haloTexture = createRadialTexture(THREE, [
    [0, "rgba(125,211,252,0.55)"],
    [0.42, "rgba(125,211,252,0.2)"],
    [1, "rgba(125,211,252,0)"],
  ])
  const haloMaterial = new THREE.SpriteMaterial({
    map: haloTexture,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const halo = new THREE.Sprite(haloMaterial)
  halo.scale.set(2.8, 2.8, 1)
  floatGroup.add(halo)

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
  let reducedMotion = motionQuery.matches

  const raycaster = new THREE.Raycaster()
  const pointerNdc = new THREE.Vector2()
  const targetParallax = { x: 0, y: 0 }
  const parallax = { x: 0, y: 0 }
  let lastHovered: AgentId | null = null
  let inView = false
  let raf = 0
  let lastTime = performance.now()
  let lastStats = 0
  // Advances only on rendered frames so pausing offscreen or in a hidden tab resumes smoothly.
  let sceneClock = 0
  let entranceDone = reducedMotion

  const applyReducedPose = () => {
    layers.forEach((layer) => {
      layer.mesh.visible = true
      layer.mesh.castShadow = true
      layer.top.opacity = 1
      layer.side.opacity = 1
    })
    softShadow.visible = true
    groundShadowMaterial.opacity = 0.32
    entranceDone = true
  }

  if (reducedMotion) applyReducedPose()

  const resize = () => {
    const rect = container.getBoundingClientRect()
    const width = Math.max(1, Math.floor(rect.width))
    const height = Math.max(1, Math.floor(rect.height))
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      width < 640 ? 1.5 : 2
    )

    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)

    const aspect = width / height
    const frustumHeight = Math.max(
      (3.2 * 1) / VIEW_FILL,
      (3.05 * 1) / (VIEW_FILL * aspect)
    )
    camera.left = (-frustumHeight * aspect) / 2
    camera.right = (frustumHeight * aspect) / 2
    camera.top = frustumHeight / 2
    camera.bottom = -frustumHeight / 2
    camera.updateProjectionMatrix()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  resize()

  const raycastAt = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null

    pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    )
    raycaster.setFromCamera(pointerNdc, camera)
    const hits = raycaster.intersectObjects(hitMeshes, false)
    const hit = hits[0]?.object.userData.agentId
    return typeof hit === "string" ? (hit as AgentId) : null
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return

    const rect = container.getBoundingClientRect()
    targetParallax.x = THREE.MathUtils.clamp(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -1,
      1
    )
    targetParallax.y = THREE.MathUtils.clamp(
      ((event.clientY - rect.top) / rect.height) * 2 - 1,
      -1,
      1
    )

    if (event.pointerType !== "mouse") return

    const hit = raycastAt(event.clientX, event.clientY)
    if (hit !== lastHovered) {
      lastHovered = hit
      container.style.cursor = hit ? "pointer" : ""
      if (hit) options.onHoverAgent(hit)
    }
  }

  const handlePointerLeave = () => {
    targetParallax.x = 0
    targetParallax.y = 0
    lastHovered = null
    container.style.cursor = ""
  }

  container.addEventListener("pointermove", handlePointerMove)
  container.addEventListener("pointerleave", handlePointerLeave)

  const update = (dt: number, now: number) => {
    const nowSeconds = now / 1000
    const activeId = options.getActiveId()
    const activeIndex = Math.max(0, AGENT_IDS.indexOf(activeId))
    let activeLayer = layers[activeIndex]

    for (const layer of layers) {
      layer.active = THREE.MathUtils.damp(
        layer.active,
        layer.id === activeId ? 1 : 0,
        HOVER_LAMBDA,
        dt
      )
    }
    const activeAmountTarget = layers[activeIndex].active

    if (!reducedMotion && !entranceDone) {
      const elapsed = now / 1000
      const shadowIn = THREE.MathUtils.clamp(elapsed / 0.45, 0, 1)
      softShadow.material.opacity = shadowIn * 0.55
      groundShadowMaterial.opacity = shadowIn * 0.32
      if (elapsed >= 0.82) entranceDone = true
    } else if (entranceDone) {
      softShadow.material.opacity = 0.55
      groundShadowMaterial.opacity = 0.32
    }

    for (const [index, layer] of layers.entries()) {
      // Soft blue bounce on the layers directly above and below the active one.
      const neighbor = Math.abs(index - activeIndex) === 1
      layer.bounce = THREE.MathUtils.damp(
        layer.bounce,
        neighbor ? activeAmountTarget : 0,
        6,
        dt
      )

      let appear = 1
      if (!reducedMotion && !entranceDone) {
        const progress = THREE.MathUtils.clamp(
          (now / 1000 - layer.delay) / 0.45,
          0,
          1
        )
        appear = progress <= 0 ? 0 : 1 - Math.pow(1 - progress, 3)
        layer.mesh.visible = appear > 0
        layer.top.opacity = appear
        layer.side.opacity = appear
        layer.mesh.castShadow = appear > 0.5
      } else {
        layer.mesh.visible = true
        layer.top.opacity = 1
        layer.side.opacity = 1
        layer.mesh.castShadow = true
      }

      const a = layer.active
      const enterY = layer.baseY * (0.74 + 0.26 * appear)
      layer.mesh.position.set(0, enterY, 0)

      if (!reducedMotion) {
        layer.mesh.position.addScaledVector(screenRight, a * ACTIVE_SHIFT)
        layer.mesh.position.addScaledVector(cameraDir, a * ACTIVE_FORWARD)
        layer.mesh.position.y += a * 0.02
      }

      layer.mesh.scale.setScalar(
        1 + (reducedMotion ? 0 : a * (ACTIVE_SCALE - 1))
      )

      const isTrace = layer.id === "trace-ai"
      layer.top.color.copy(inactiveTop).lerp(layer.activeColor, a)
      layer.top.emissiveIntensity =
        a * (isTrace ? 0.24 : 0.2) + layer.bounce * 0.05
      layer.top.roughness = THREE.MathUtils.lerp(0.55, isTrace ? 0.16 : 0.32, a)
      layer.top.metalness = THREE.MathUtils.lerp(0.5, isTrace ? 0.18 : 0.25, a)
      layer.top.clearcoat = THREE.MathUtils.lerp(0.28, isTrace ? 0.95 : 0.75, a)
      layer.top.clearcoatRoughness = THREE.MathUtils.lerp(0.5, isTrace ? 0.12 : 0.28, a)

      layer.side.color.copy(inactiveSide).lerp(activeEdge, a)
      layer.side.emissiveIntensity = a * 0.34 + layer.bounce * 0.1
      layer.side.roughness = THREE.MathUtils.lerp(0.48, 0.3, a)
      layer.side.metalness = THREE.MathUtils.lerp(0.62, 0.35, a)

      layer.details.update(a, nowSeconds, reducedMotion, dt)
    }

    if (reducedMotion) {
      floatGroup.position.y = 0
      root.rotation.set(0, 0, 0)
      root.position.set(0, 0, 0)
      parallax.x = 0
      parallax.y = 0
    } else {
      const floatTime = Math.max(0, nowSeconds - 0.82)
      floatGroup.position.y =
        Math.sin(floatTime * ((Math.PI * 2) / 5)) * 0.055

      parallax.x = THREE.MathUtils.damp(parallax.x, targetParallax.x, 4.5, dt)
      parallax.y = THREE.MathUtils.damp(parallax.y, targetParallax.y, 4.5, dt)
      root.rotation.y = parallax.x * THREE.MathUtils.degToRad(6)
      root.rotation.x = parallax.y * THREE.MathUtils.degToRad(4)
      root.position.x = parallax.x * 0.07
      root.position.y = -parallax.y * 0.05
    }

    const pulse = reducedMotion
      ? 1
      : 1 + 0.12 * Math.sin(nowSeconds * ((Math.PI * 2) / 5) * 0.8)
    const activeAmount = activeLayer?.active ?? 0

    if (activeLayer) {
      halo.position.copy(activeLayer.mesh.position)
      halo.position.addScaledVector(cameraDir, 0.08)
    }
    haloMaterial.opacity =
      activeAmount * (reducedMotion ? 0.03 : 0.06) * pulse
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!inView || document.hidden) return

    const rawDt = Math.max(0, (now - lastTime) / 1000)
    const dt = Math.min(rawDt, 0.1)
    lastTime = now
    sceneClock += Math.min(rawDt, 0.25)
    update(dt, sceneClock * 1000)
    renderer.render(scene, camera)
    if (now - lastStats > 1000) {
      lastStats = now
      container.dataset.drawCalls = String(renderer.info.render.calls)
      container.dataset.triangles = String(renderer.info.render.triangles)
    }
  }

  const startLoop = () => {
    if (raf) return
    lastTime = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const stopLoop = () => {
    if (!raf) return
    cancelAnimationFrame(raf)
    raf = 0
  }

  const viewObserver = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting)
      if (inView) {
        startLoop()
      } else {
        stopLoop()
      }
    },
    { threshold: 0.12 }
  )
  viewObserver.observe(container)

  const handleVisibility = () => {
    if (document.hidden) {
      stopLoop()
    } else if (inView) {
      lastTime = performance.now()
      startLoop()
    }
  }
  document.addEventListener("visibilitychange", handleVisibility)

  const handleMotionChange = (event: MediaQueryListEvent) => {
    reducedMotion = event.matches
    if (reducedMotion) applyReducedPose()
  }
  motionQuery.addEventListener("change", handleMotionChange)

  return () => {
    stopLoop()
    resizeObserver.disconnect()
    viewObserver.disconnect()
    document.removeEventListener("visibilitychange", handleVisibility)
    motionQuery.removeEventListener("change", handleMotionChange)
    container.removeEventListener("pointermove", handlePointerMove)
    container.removeEventListener("pointerleave", handlePointerLeave)
    container.style.cursor = ""

    geometry.dispose()
    baseTexture.dispose()
    ringTexture.dispose()
    shadowTexture.dispose()
    haloTexture.dispose()
    hitMaterial.dispose()
    softShadow.geometry.dispose()
    ;(softShadow.material as Three.Material).dispose()
    groundShadow.geometry.dispose()
    groundShadowMaterial.dispose()
    haloMaterial.dispose()

    for (const layer of layers) {
      layer.top.dispose()
      layer.side.dispose()
    }

    for (const mesh of instancedMeshes) mesh.dispose()
    for (const resource of extraDisposables) resource.dispose()

    renderer.dispose()
    renderer.forceContextLoss()
  }
}

export function AgentStack3D({
  activeId,
  onHoverAgent,
}: {
  activeId: AgentId
  onHoverAgent: (id: AgentId) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activeIdRef = useRef(activeId)
  const onHoverRef = useRef(onHoverAgent)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])

  useEffect(() => {
    onHoverRef.current = onHoverAgent
  }, [onHoverAgent])

  useEffect(() => {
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
          getActiveId: () => activeIdRef.current,
          onHoverAgent: (id) => onHoverRef.current(id),
        })
        container.dataset.ready = "true"
      } catch {
        if (!cancelled) setFallback(true)
      }
    }

    const nearObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        nearObserver.disconnect()
        void init()
      },
      { rootMargin: "500px 0px" }
    )
    nearObserver.observe(container)

    return () => {
      cancelled = true
      nearObserver.disconnect()
      dispose?.()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`tr-agent-visual${fallback ? " is-fallback" : ""}`}
      data-active-agent={activeId}
    >
      {fallback ? (
        <div className="tr-agent-fallback" aria-hidden="true">
          {AGENT_IDS.map((id) => (
            <span
              key={id}
              className={`tr-agent-fallback-layer${id === activeId ? " is-active" : ""}`}
            />
          ))}
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="tr-agent-canvas"
          aria-hidden="true"
        />
      )}
    </div>
  )
}
