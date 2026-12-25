import { useEffect, useRef } from "react"
import { useReducedMotion } from "motion/react"

const DEG = Math.PI / 180
const CENTER_LON = 118
const PITCH = -3 * DEG
const ROLL = -12 * DEG
const FAST_SPEED = 72
const SLOW_SPEED = 9
const REVEAL_MIN = 220
const REVEAL_MAX = 280

type Ring = [number, number][]

type PreparedRing = {
  start: number
  length: number
  clockwise: boolean
}

type PreparedLand = {
  sinLat: Float32Array
  cosLat: Float32Array
  lon: Float32Array
  rings: PreparedRing[]
  maxRing: number
}

type ClippedRun = {
  entryX: number
  entryY: number
  exitX: number
  exitY: number
  verts: number[]
  next: number
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function prepareLand(rings: Ring[]): PreparedLand {
  let total = 0
  for (const ring of rings) total += ring.length
  const sinLat = new Float32Array(total)
  const cosLat = new Float32Array(total)
  const lon = new Float32Array(total)
  const prepared: PreparedRing[] = []
  let offset = 0
  let maxRing = 0
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const [lng, lat] = ring[i]
      const latRad = lat * DEG
      sinLat[offset + i] = Math.sin(latRad)
      cosLat[offset + i] = Math.cos(latRad)
      lon[offset + i] = (lng - CENTER_LON) * DEG
    }
    // Orientasi spherical menentukan arah busur horizon saat clipping.
    let solid = 0
    if (ring.length >= 3) {
      const ax = cosLat[offset] * Math.sin(lon[offset])
      const ay = sinLat[offset]
      const az = cosLat[offset] * Math.cos(lon[offset])
      for (let i = 1; i < ring.length - 1; i++) {
        const bi = offset + i
        const ci = offset + i + 1
        const bx = cosLat[bi] * Math.sin(lon[bi])
        const by = sinLat[bi]
        const bz = cosLat[bi] * Math.cos(lon[bi])
        const cx = cosLat[ci] * Math.sin(lon[ci])
        const cy = sinLat[ci]
        const cz = cosLat[ci] * Math.cos(lon[ci])
        const det =
          ax * (by * cz - bz * cy) +
          ay * (bz * cx - bx * cz) +
          az * (bx * cy - by * cx)
        const den =
          1 +
          (ax * bx + ay * by + az * bz) +
          (bx * cx + by * cy + bz * cz) +
          (cx * ax + cy * ay + cz * az)
        solid += 2 * Math.atan2(det, den)
      }
    }
    prepared.push({
      start: offset,
      length: ring.length,
      clockwise: solid < 0,
    })
    offset += ring.length
    maxRing = Math.max(maxRing, ring.length)
  }
  return { sinLat, cosLat, lon, rings: prepared, maxRing }
}

function drawGlobe(
  ctx: CanvasRenderingContext2D,
  size: number,
  land: PreparedLand | null,
  angleDeg: number
) {
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.43
  const dpr = size / 600
  const tau = Math.PI * 2

  ctx.clearRect(0, 0, size, size)

  const halo = ctx.createRadialGradient(cx, cy, r * 0.98, cx, cy, r * 1.28)
  halo.addColorStop(0, "rgba(244, 244, 239, 0.03)")
  halo.addColorStop(0.55, "rgba(244, 244, 239, 0.01)")
  halo.addColorStop(1, "rgba(244, 244, 239, 0)")
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(cx, cy, r * 1.26, 0, tau)
  ctx.fill()

  const ocean = ctx.createRadialGradient(
    cx - r * 0.36,
    cy - r * 0.38,
    r * 0.04,
    cx,
    cy,
    r * 1.04
  )
  ocean.addColorStop(0, "#3d423f")
  ocean.addColorStop(0.36, "#242827")
  ocean.addColorStop(0.74, "#161918")
  ocean.addColorStop(1, "#101010")
  ctx.fillStyle = ocean
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, tau)
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, tau)
  ctx.clip()

  const cp = Math.cos(PITCH)
  const sp = Math.sin(PITCH)
  const cr = Math.cos(ROLL)
  const sr = Math.sin(ROLL)
  const angle = angleDeg * DEG

  const project = (latRad: number, lonRad: number) => {
    const lo = lonRad + angle
    const c = Math.cos(latRad)
    const x0 = c * Math.sin(lo)
    const y0 = Math.sin(latRad)
    const z0 = c * Math.cos(lo)
    const y1 = y0 * cp - z0 * sp
    const z1 = y0 * sp + z0 * cp
    return [x0 * cr - y1 * sr, x0 * sr + y1 * cr, z1] as const
  }

  // Graticule: faint, keeps the spin readable without competing with coastlines.
  ctx.strokeStyle = "rgba(244, 244, 239, 0.045)"
  ctx.lineWidth = Math.max(0.7, dpr * 0.9)
  ctx.beginPath()
  for (let lng = -180; lng < 180; lng += 30) {
    let pen = false
    for (let lat = -78; lat <= 78; lat += 4) {
      const [x, y, z] = project(lat * DEG, lng * DEG)
      if (z <= 0) {
        pen = false
        continue
      }
      const sx = cx + x * r
      const sy = cy - y * r
      if (pen) ctx.lineTo(sx, sy)
      else {
        ctx.moveTo(sx, sy)
        pen = true
      }
    }
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    let pen = false
    for (let lng = -180; lng <= 180; lng += 5) {
      const [x, y, z] = project(lat * DEG, lng * DEG)
      if (z <= 0) {
        pen = false
        continue
      }
      const sx = cx + x * r
      const sy = cy - y * r
      if (pen) ctx.lineTo(sx, sy)
      else {
        ctx.moveTo(sx, sy)
        pen = true
      }
    }
  }
  ctx.stroke()

  if (land) {
    const { sinLat, cosLat, lon, rings, maxRing } = land
    const px = new Float32Array(maxRing)
    const py = new Float32Array(maxRing)
    const pz = new Float32Array(maxRing)
    const fillPath = new Path2D()
    const coastPath = new Path2D()

    const horizonPoint = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number
    ) => {
      const t = az / (az - bz)
      let ix = ax + t * (bx - ax)
      let iy = ay + t * (by - ay)
      const len = Math.hypot(ix, iy) || 1
      ix /= len
      iy /= len
      return [ix, iy] as const
    }

    for (const ring of rings) {
      const { start, length, clockwise } = ring
      if (length < 3) continue

      let visibleCount = 0
      for (let i = 0; i < length; i++) {
        const idx = start + i
        const lo = lon[idx] + angle
        const sl = sinLat[idx]
        const cl = cosLat[idx]
        const x0 = cl * Math.sin(lo)
        const y0 = sl
        const z0 = cl * Math.cos(lo)
        const y1 = y0 * cp - z0 * sp
        const z1 = y0 * sp + z0 * cp
        const x = x0 * cr - y1 * sr
        const y = x0 * sr + y1 * cr
        px[i] = x
        py[i] = y
        pz[i] = z1
        if (z1 > 0) visibleCount++
      }

      if (visibleCount === 0) continue

      if (visibleCount === length) {
        fillPath.moveTo(cx + px[0] * r, cy - py[0] * r)
        coastPath.moveTo(cx + px[0] * r, cy - py[0] * r)
        for (let i = 1; i < length; i++) {
          fillPath.lineTo(cx + px[i] * r, cy - py[i] * r)
          coastPath.lineTo(cx + px[i] * r, cy - py[i] * r)
        }
        fillPath.closePath()
        coastPath.closePath()
        continue
      }

      // Mulai dari titik masuk hemisphere agar run yang melintasi akhir array
      // tidak terpecah menjadi dua subpath.
      let entryIdx = -1
      for (let i = 0; i < length; i++) {
        const prev = (i - 1 + length) % length
        if (pz[prev] <= 0 && pz[i] > 0) {
          entryIdx = i
          break
        }
      }
      if (entryIdx < 0) continue

      // Kumpulkan run yang terlihat beserta titik masuk/keluar horizon.
      const runs: ClippedRun[] = []
      let prev = (entryIdx - 1 + length) % length
      const [entryX, entryY] = horizonPoint(
        px[prev],
        py[prev],
        pz[prev],
        px[entryIdx],
        py[entryIdx],
        pz[entryIdx]
      )
      let run: ClippedRun = {
        entryX,
        entryY,
        exitX: 0,
        exitY: 0,
        verts: [entryIdx],
        next: -1,
      }

      prev = entryIdx
      for (let step = 1; step < length; step++) {
        const curr = (entryIdx + step) % length
        const prevVisible = pz[prev] > 0
        const currVisible = pz[curr] > 0

        if (prevVisible && currVisible) {
          run.verts.push(curr)
        } else if (prevVisible && !currVisible) {
          const [nextExitX, nextExitY] = horizonPoint(
            px[prev],
            py[prev],
            pz[prev],
            px[curr],
            py[curr],
            pz[curr]
          )
          run.exitX = nextExitX
          run.exitY = nextExitY
          runs.push(run)
        } else if (!prevVisible && currVisible) {
          const [nextEntryX, nextEntryY] = horizonPoint(
            px[prev],
            py[prev],
            pz[prev],
            px[curr],
            py[curr],
            pz[curr]
          )
          run = {
            entryX: nextEntryX,
            entryY: nextEntryY,
            exitX: 0,
            exitY: 0,
            verts: [curr],
            next: -1,
          }
        }
        prev = curr
      }

      // Sambungkan tiap exit ke entry terdekat searah orientasi ring di
      // sepanjang lingkaran horizon. Ini memasangkan run yang benar walau
      // ring memotong horizon lebih dari dua kali.
      for (let i = 0; i < runs.length; i++) {
        const currentRun = runs[i]
        let best = i
        let bestDelta = Infinity
        for (let j = 0; j < runs.length; j++) {
          const candidate = runs[j]
          const delta = clockwise
            ? Math.atan2(currentRun.exitY, currentRun.exitX) -
              Math.atan2(candidate.entryY, candidate.entryX)
            : Math.atan2(candidate.entryY, candidate.entryX) -
              Math.atan2(currentRun.exitY, currentRun.exitX)
          const wrapped = ((delta % tau) + tau) % tau
          if (wrapped < bestDelta) {
            bestDelta = wrapped
            best = j
          }
        }
        currentRun.next = best
      }

      const visited = new Array<boolean>(runs.length).fill(false)
      for (let startRun = 0; startRun < runs.length; startRun++) {
        if (visited[startRun]) continue
        let cursor = startRun
        let first = true
        while (!visited[cursor]) {
          visited[cursor] = true
          const activeRun = runs[cursor]
          const entrySx = cx + activeRun.entryX * r
          const entrySy = cy - activeRun.entryY * r
          if (first) {
            fillPath.moveTo(entrySx, entrySy)
            first = false
          }
          coastPath.moveTo(entrySx, entrySy)
          for (const vertex of activeRun.verts) {
            const sx = cx + px[vertex] * r
            const sy = cy - py[vertex] * r
            fillPath.lineTo(sx, sy)
            coastPath.lineTo(sx, sy)
          }
          const exitSx = cx + activeRun.exitX * r
          const exitSy = cy - activeRun.exitY * r
          fillPath.lineTo(exitSx, exitSy)
          coastPath.lineTo(exitSx, exitSy)

          const nextRun = runs[activeRun.next]
          const nextEntrySx = cx + nextRun.entryX * r
          const nextEntrySy = cy - nextRun.entryY * r
          if (
            Math.hypot(
              activeRun.exitX - nextRun.entryX,
              activeRun.exitY - nextRun.entryY
            ) > 1e-5
          ) {
            fillPath.arc(
              cx,
              cy,
              r,
              -Math.atan2(activeRun.exitY, activeRun.exitX),
              -Math.atan2(nextRun.entryY, nextRun.entryX),
              !clockwise
            )
          }
          fillPath.lineTo(nextEntrySx, nextEntrySy)
          cursor = activeRun.next
        }
        fillPath.closePath()
      }
    }

    const landFill = ctx.createLinearGradient(
      cx - r,
      cy - r,
      cx + r,
      cy + r
    )
    landFill.addColorStop(0, "#5b605a")
    landFill.addColorStop(0.55, "#3d423e")
    landFill.addColorStop(1, "#262a28")
    ctx.fillStyle = landFill
    ctx.fill(fillPath, "nonzero")
    ctx.strokeStyle = "rgba(226, 229, 222, 0.62)"
    ctx.lineWidth = Math.max(0.8, dpr * 0.95)
    ctx.lineJoin = "round"
    ctx.stroke(coastPath)
  }

  const shade = ctx.createRadialGradient(
    cx - r * 0.36,
    cy - r * 0.38,
    r * 0.1,
    cx,
    cy,
    r * 1.05
  )
  shade.addColorStop(0.34, "rgba(0, 0, 0, 0)")
  shade.addColorStop(0.72, "rgba(0, 0, 0, 0.14)")
  shade.addColorStop(1, "rgba(0, 0, 0, 0.42)")
  ctx.fillStyle = shade
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, tau)
  ctx.fill()
  ctx.restore()

  const rim = ctx.createLinearGradient(
    cx - r * 0.7,
    cy - r * 0.7,
    cx + r * 0.7,
    cy + r * 0.7
  )
  rim.addColorStop(0, "rgba(244, 244, 239, 0.1)")
  rim.addColorStop(0.5, "rgba(244, 244, 239, 0.02)")
  rim.addColorStop(1, "rgba(244, 244, 239, 0.055)")
  ctx.strokeStyle = rim
  ctx.lineWidth = Math.max(0.7, dpr * 0.85)
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, tau)
  ctx.stroke()
}

export function AudienceGlobe() {
  const globeRef = useRef<HTMLDivElement>(null)
  const revealRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduceMotion = useReducedMotion() ?? false

  useEffect(() => {
    const globe = globeRef.current
    const reveal = revealRef.current
    const canvas = canvasRef.current
    if (!globe || !reveal || !canvas) return
    const section = globe.closest<HTMLElement>(".tr-audience")
    if (!section) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let land: PreparedLand | null = null
    let landAbort: AbortController | null = null
    let raf = 0
    let running = false
    let inView = true
    let last = performance.now()
    let angle = 0
    let speed = 0
    let progress = -1
    let dirty = true
    let revealPx = 260
    let resizeObserver: ResizeObserver | null = null

    const computeRevealPx = () => {
      revealPx = Math.min(
        REVEAL_MAX,
        Math.max(REVEAL_MIN, window.innerHeight * 0.3)
      )
    }
    computeRevealPx()

    const computeProgress = () => {
      if (reduceMotion) return 1
      const rect = section.getBoundingClientRect()
      const start = window.innerHeight * 0.72
      return clamp01((start - rect.top) / revealPx)
    }

    const applyReveal = (p: number) => {
      if (reduceMotion) {
        reveal.style.opacity = "1"
        reveal.style.transform = "none"
        return
      }
      reveal.style.opacity = p.toFixed(3)
      reveal.style.transform = `translate3d(${((1 - p) * 44).toFixed(2)}px, 0, 0) scale(${(
        0.95 +
        0.05 * p
      ).toFixed(4)})`
    }

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect()
      const cssSize = Math.min(rect.width, rect.height)
      if (cssSize < 1) return false
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const next = Math.max(1, Math.round(cssSize * dpr))
      if (canvas.width !== next || canvas.height !== next) {
        canvas.width = next
        canvas.height = next
        return true
      }
      return false
    }

    const render = () => {
      const changed = resizeCanvas()
      if (!changed && !dirty) return
      if (canvas.width < 2) return
      if (!land) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        dirty = false
        return
      }
      drawGlobe(ctx, canvas.width, land, angle)
      dirty = false
    }

    const tick = (now: number) => {
      if (!running) return
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now

      const p = computeProgress()
      if (p !== progress) {
        progress = p
        applyReveal(p)
        dirty = true
      }

      if (!reduceMotion) {
        const fast = p >= 0.95
        const target = fast ? FAST_SPEED : SLOW_SPEED * p
        const tau = fast ? 0.18 : 0.4
        speed += (target - speed) * (1 - Math.exp(-dt / tau))
        if (Math.abs(speed) > 0.01) {
          angle = (angle + speed * dt) % 360
          dirty = true
        }
      }

      render()
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (running || document.hidden || !inView) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const onResize = () => {
      computeRevealPx()
      dirty = true
      if (!running) {
        progress = -1
        applyReveal(computeProgress())
        render()
      }
    }

    const onVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    applyReveal(computeProgress())
    render()

    resizeObserver = new ResizeObserver(() => {
      dirty = true
      if (!running) render()
    })
    resizeObserver.observe(canvas)
    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting)
        if (inView) start()
        else stop()
      },
      { rootMargin: "60px 0px" }
    )
    observer.observe(globe)

    landAbort = new AbortController()
    fetch("/landing/land-coast.json", { signal: landAbort.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Ring[] | null) => {
        if (!data) return
        land = prepareLand(data)
        dirty = true
        if (!running) render()
      })
      .catch(() => {})

    start()

    return () => {
      stop()
      observer.disconnect()
      resizeObserver?.disconnect()
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onVisibility)
      landAbort?.abort()
    }
  }, [reduceMotion])

  return (
    <div ref={globeRef} className="tr-audience-globe" aria-hidden="true">
      <div ref={revealRef} className="tr-globe-reveal">
        <img
          className="tr-globe-fallback"
          src="/landing/globe-fallback.svg"
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <canvas ref={canvasRef} className="tr-globe-canvas" />
      </div>
    </div>
  )
}
