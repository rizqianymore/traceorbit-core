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

type PreparedLand = {
  sinLat: Float32Array
  cosLat: Float32Array
  lon: Float32Array
  rings: Array<[number, number]>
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
  const bounds: Array<[number, number]> = []
  let offset = 0
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const [lng, lat] = ring[i]
      const latRad = lat * DEG
      sinLat[offset + i] = Math.sin(latRad)
      cosLat[offset + i] = Math.cos(latRad)
      lon[offset + i] = (lng - CENTER_LON) * DEG
    }
    bounds.push([offset, ring.length])
    offset += ring.length
  }
  return { sinLat, cosLat, lon, rings: bounds }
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
    const { sinLat, cosLat, lon, rings } = land
    ctx.beginPath()
    for (const [start, length] of rings) {
      let prevX = 0
      let prevY = 0
      let prevZ = 0
      let prevVisible = false
      let started = false

      const edge = (
        ax: number,
        ay: number,
        az: number,
        av: boolean,
        bx: number,
        by: number,
        bz: number,
        bv: boolean
      ) => {
        if (av && bv) {
          if (!started) {
            ctx.moveTo(cx + ax * r, cy - ay * r)
            started = true
          }
          ctx.lineTo(cx + bx * r, cy - by * r)
        } else if (av && !bv) {
          const t = az / (az - bz)
          const ix = ax + t * (bx - ax)
          const iy = ay + t * (by - ay)
          const len = Math.hypot(ix, iy) || 1
          if (!started) {
            ctx.moveTo(cx + ax * r, cy - ay * r)
            started = true
          }
          ctx.lineTo(cx + (ix / len) * r, cy - (iy / len) * r)
          started = false
        } else if (!av && bv) {
          const t = az / (az - bz)
          const ix = ax + t * (bx - ax)
          const iy = ay + t * (by - ay)
          const len = Math.hypot(ix, iy) || 1
          ctx.moveTo(cx + (ix / len) * r, cy - (iy / len) * r)
          ctx.lineTo(cx + bx * r, cy - by * r)
          started = true
        }
      }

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
        const z = z1
        const visible = z > 0
        if (i > 0) {
          edge(prevX, prevY, prevZ, prevVisible, x, y, z, visible)
        }
        prevX = x
        prevY = y
        prevZ = z
        prevVisible = visible
      }
      if (length > 1) {
        const idx = start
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
        const z = z1
        edge(prevX, prevY, prevZ, prevVisible, x, y, z, z > 0)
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
    ctx.fill("nonzero")
    ctx.strokeStyle = "rgba(226, 229, 222, 0.62)"
    ctx.lineWidth = Math.max(0.8, dpr * 0.95)
    ctx.lineJoin = "round"
    ctx.stroke()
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
