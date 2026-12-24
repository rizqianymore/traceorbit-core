import { useEffect, useRef, type CSSProperties } from "react"

const REVEAL_MIN = 250
const REVEAL_MAX = 300

const RINGS = [
  { name: "inner", duration: "14s", start: "0deg" },
  { name: "middle", duration: "22s", start: "-95deg" },
  { name: "outer", duration: "32s", start: "160deg" },
] as const

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

export function PostHeroBackdrop() {
  const bgRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bg = bgRef.current
    if (!bg) return
    const stage = bg.closest<HTMLElement>(".tr-posthero-stage")
    if (!stage) return

    let raf = 0
    let running = false
    let progress = -1
    let revealPx = 280

    const computeRevealPx = () => {
      revealPx = Math.min(
        REVEAL_MAX,
        Math.max(REVEAL_MIN, window.innerHeight * 0.3)
      )
    }
    computeRevealPx()

    const apply = () => {
      const p = clamp01(-stage.getBoundingClientRect().top / revealPx)
      if (p === progress) return
      progress = p
      bg.style.opacity = p.toFixed(3)
    }

    const tick = () => {
      if (!running) return
      apply()
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (running || document.hidden) return
      running = true
      raf = requestAnimationFrame(tick)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const onVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    const onResize = () => {
      computeRevealPx()
      progress = -1
      apply()
    }

    apply()
    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)

    start()

    return () => {
      stop()
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return (
    <div ref={bgRef} className="tr-posthero-bg" aria-hidden="true">
      <div className="tr-posthero-folds">
        <div className="tr-folds-place">
          {RINGS.map((ring) => (
            <div
              key={ring.name}
              className={`tr-ring tr-ring-${ring.name}`}
              style={
                {
                  "--ring-dur": ring.duration,
                  "--ring-start": ring.start,
                } as CSSProperties
              }
            >
              <img
                src={`/landing/ring-${ring.name}.svg`}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="tr-posthero-scrim" />
    </div>
  )
}
