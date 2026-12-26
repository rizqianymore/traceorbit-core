import { useEffect, useRef, type CSSProperties } from "react"

const REVEAL_MIN = 250
const REVEAL_MAX = 300

type Panel = {
  id: string
  side: "left" | "right"
  x: number
  y: number
  w: number
  h: number
  travel: number
  duration: number
  delay: number
  z: number
  mobileHidden?: boolean
}

const PANELS: Panel[] = [
  {
    id: "l1",
    side: "left",
    x: -6,
    y: 5,
    w: 38,
    h: 16,
    travel: 112,
    duration: 13,
    delay: 0,
    z: 2,
  },
  {
    id: "l2",
    side: "left",
    x: 19,
    y: 10,
    w: 33,
    h: 17,
    travel: 92,
    duration: 11,
    delay: 1.4,
    z: 3,
    mobileHidden: true,
  },
  {
    id: "l3",
    side: "left",
    x: -5,
    y: 27,
    w: 36,
    h: 15,
    travel: 100,
    duration: 14,
    delay: 0.6,
    z: 1,
  },
  {
    id: "l4",
    side: "left",
    x: 27,
    y: 30,
    w: 18,
    h: 21,
    travel: 48,
    duration: 9,
    delay: 2.1,
    z: 2,
    mobileHidden: true,
  },
  {
    id: "l5",
    side: "left",
    x: -7,
    y: 45,
    w: 32,
    h: 19,
    travel: 84,
    duration: 12,
    delay: 3,
    z: 1,
  },

  {
    id: "r1",
    side: "right",
    x: 74,
    y: 36,
    w: 34,
    h: 19,
    travel: -104,
    duration: 14,
    delay: 0.4,
    z: 2,
  },
  {
    id: "r2",
    side: "right",
    x: 54,
    y: 46,
    w: 20,
    h: 22,
    travel: -52,
    duration: 10,
    delay: 1.8,
    z: 3,
    mobileHidden: true,
  },
  {
    id: "r3",
    side: "right",
    x: 64,
    y: 56,
    w: 37,
    h: 17,
    travel: -96,
    duration: 12,
    delay: 0.9,
    z: 1,
  },
  {
    id: "r4",
    side: "right",
    x: 48,
    y: 74,
    w: 47,
    h: 18,
    travel: -110,
    duration: 15,
    delay: 2.4,
    z: 1,
  },
  {
    id: "r5",
    side: "right",
    x: 68,
    y: 82,
    w: 35,
    h: 16,
    travel: -88,
    duration: 11,
    delay: 3.2,
    z: 2,
    mobileHidden: true,
  },
]

function panelDepth(z: number) {
  return z >= 3 ? "front" : z === 2 ? "mid" : "back"
}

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
      <div className="tr-panels">
        {PANELS.map((panel) => (
          <div
            key={panel.id}
            className={`tr-panel tr-panel-${panel.side} tr-panel-${panelDepth(panel.z)}`}
            data-mobile-hidden={panel.mobileHidden ? "" : undefined}
            style={
              {
                "--panel-x": `${panel.x}%`,
                "--panel-y": `${panel.y}%`,
                "--panel-w": `${panel.w}%`,
                "--panel-h": `${panel.h}%`,
                "--panel-travel": `${panel.travel}px`,
                "--panel-dur": `${panel.duration}s`,
                "--panel-delay": `${panel.delay}s`,
                "--panel-z": panel.z,
              } as CSSProperties
            }
          >
            <div className="tr-panel-grain" />
          </div>
        ))}
      </div>
      <div className="tr-posthero-scrim" />
    </div>
  )
}
