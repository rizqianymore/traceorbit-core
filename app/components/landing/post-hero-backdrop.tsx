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
  phase: number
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
    travel: 140,
    duration: 8,
    phase: 0,
    z: 3,
  },
  {
    id: "l2",
    side: "left",
    x: 19,
    y: 10,
    w: 33,
    h: 17,
    travel: 105,
    duration: 12,
    phase: 0.15,
    z: 2,
    mobileHidden: true,
  },
  {
    id: "l3",
    side: "left",
    x: -5,
    y: 27,
    w: 36,
    h: 15,
    travel: 65,
    duration: 19,
    phase: 0.25,
    z: 1,
  },
  {
    id: "l4",
    side: "left",
    x: 27,
    y: 30,
    w: 18,
    h: 21,
    travel: 165,
    duration: 10,
    phase: 0.1,
    z: 3,
    mobileHidden: true,
  },
  {
    id: "l5",
    side: "left",
    x: -7,
    y: 45,
    w: 32,
    h: 19,
    travel: 90,
    duration: 15,
    phase: 0.3,
    z: 2,
  },

  {
    id: "r1",
    side: "right",
    x: 74,
    y: 36,
    w: 34,
    h: 19,
    travel: -155,
    duration: 9,
    phase: 0.2,
    z: 3,
  },
  {
    id: "r2",
    side: "right",
    x: 54,
    y: 46,
    w: 20,
    h: 22,
    travel: -70,
    duration: 21,
    phase: 0.1,
    z: 1,
    mobileHidden: true,
  },
  {
    id: "r3",
    side: "right",
    x: 64,
    y: 56,
    w: 37,
    h: 17,
    travel: -115,
    duration: 13,
    phase: 0.35,
    z: 2,
  },
  {
    id: "r4",
    side: "right",
    x: 48,
    y: 74,
    w: 47,
    h: 18,
    travel: -135,
    duration: 7,
    phase: 0.05,
    z: 3,
  },
  {
    id: "r5",
    side: "right",
    x: 68,
    y: 82,
    w: 35,
    h: 16,
    travel: -55,
    duration: 17,
    phase: 0.25,
    z: 1,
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
    let progress = -1
    let revealPx = 280

    const computeRevealPx = () => {
      revealPx = Math.min(
        REVEAL_MAX,
        Math.max(REVEAL_MIN, window.innerHeight * 0.3)
      )
    }

    const apply = () => {
      raf = 0
      const p = clamp01(-stage.getBoundingClientRect().top / revealPx)
      if (p === progress) return
      progress = p
      bg.style.opacity = p.toFixed(3)
    }

    const schedule = () => {
      if (raf) return
      raf = requestAnimationFrame(apply)
    }

    const onResize = () => {
      computeRevealPx()
      progress = -1
      schedule()
    }

    const onVisibility = () => {
      bg.classList.toggle("is-paused", document.hidden)
      if (!document.hidden) schedule()
    }

    computeRevealPx()
    apply()
    bg.classList.toggle("is-paused", document.hidden)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", schedule)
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
            data-panel={panel.id}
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
                "--panel-phase": panel.phase,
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
