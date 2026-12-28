import { useCallback, useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, easeOut } from "~/components/landing/motion"
import {
  WorkflowTerrain,
  type MarkerScreen,
  type TerrainStatus,
} from "~/components/landing/workflow-terrain"
import { WORKFLOW_STEPS } from "~/lib/workflow-steps"

const STEPS = WORKFLOW_STEPS

// Reading windows: intro, then four stages with the decision stage given the
// longest hold. Values match the timeline documented beside the CSS track.
const STAGE_STARTS = [0.1, 0.31, 0.53, 0.81]
const STAGE_TARGETS = [0.165, 0.375, 0.625, 0.875]
const MARKER_FALLBACK: Array<[number, number]> = [
  [12, 83],
  [42, 63],
  [68, 40],
  [90, 14],
]

const impacts = [
  {
    label: "dana dicegah",
    to: 2.4,
    format: (value: number) =>
      `Rp${new Intl.NumberFormat("id-ID", {
        maximumFractionDigits: 1,
      }).format(value)} M`,
  },
  {
    label: "waktu investigasi",
    to: 8,
    format: (value: number) => `${Math.round(value)} menit`,
  },
  {
    label: "akun UMKM terlindungi",
    to: 1204,
    format: (value: number) =>
      new Intl.NumberFormat("id-ID").format(Math.round(value)),
  },
  {
    label: "false positive",
    to: -32,
    format: (value: number) => `${Math.round(value)}%`,
  },
]

function activeForProgress(progress: number) {
  if (progress >= STAGE_STARTS[3]) return 3
  if (progress >= STAGE_STARTS[2]) return 2
  if (progress >= STAGE_STARTS[1]) return 1
  return 0
}

function StatValue({
  to,
  format,
  delay,
  reduced,
}: {
  to: number
  format: (value: number) => string
  delay: number
  reduced: boolean
}) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [value, setValue] = useState(reduced ? to : 0)

  useEffect(() => {
    if (reduced) {
      setValue(to)
      return
    }
    const element = ref.current
    if (!element) return

    let raf = 0
    let started = false
    let start = 0
    let timer = 0

    const run = (now: number) => {
      if (!started) {
        started = true
        start = now
      }
      const progress = Math.min(1, (now - start) / 1200)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(to * eased)
      if (progress < 1) {
        raf = requestAnimationFrame(run)
      } else {
        setValue(to)
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        timer = window.setTimeout(() => {
          raf = requestAnimationFrame(run)
        }, delay)
      },
      { threshold: 0.4 }
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [delay, reduced, to])

  return (
    <p ref={ref} className="tr-flow-stat-value">
      {format(value)}
    </p>
  )
}

export function AgentFlow() {
  // Read after mount so the server and first client render agree.
  const [reduceMotion, setReduceMotion] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [status, setStatus] = useState<TerrainStatus>("loading")
  const progressRef = useRef(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const visualRef = useRef<HTMLDivElement>(null)
  const markerLayerRef = useRef<HTMLDivElement>(null)
  const markerRefs = useRef<Array<HTMLButtonElement | null>>([])
  const navCancelRef = useRef<(() => void) | null>(null)
  const firstRenderRef = useRef(true)

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduceMotion(query.matches)
    sync()
    query.addEventListener("change", sync)
    return () => query.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    if (status === "fallback") {
      markerLayerRef.current?.setAttribute("data-positioned", "true")
    }
  }, [status])

  useEffect(() => {
    firstRenderRef.current = false
  }, [])

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    if (!track || !stage) return

    let raf = 0
    let queued = false

    const update = () => {
      queued = false
      const rect = track.getBoundingClientRect()
      const stageHeight = Math.min(stage.offsetHeight, window.innerHeight)
      const max = Math.max(1, track.offsetHeight - stageHeight)
      const progress = Math.max(0, Math.min(1, -rect.top / max))
      progressRef.current = progress
      const next = activeForProgress(progress)
      setActiveIndex((current) => (current === next ? current : next))
    }

    const queueUpdate = () => {
      if (queued) return
      queued = true
      raf = requestAnimationFrame(update)
    }

    const onResize = () => {
      queued = false
      cancelAnimationFrame(raf)
      update()
    }

    update()
    window.addEventListener("scroll", queueUpdate, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", queueUpdate)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  useEffect(() => {
    return () => {
      navCancelRef.current?.()
    }
  }, [])

  const jumpToStage = useCallback(
    (index: number) => {
      const track = trackRef.current
      const stage = stageRef.current
      if (!track || !stage) return

      navCancelRef.current?.()

      const target = Math.max(0, Math.min(3, index))
      const stageHeight = Math.min(stage.offsetHeight, window.innerHeight)
      const max = Math.max(1, track.offsetHeight - stageHeight)
      const top =
        window.scrollY +
        track.getBoundingClientRect().top +
        STAGE_TARGETS[target] * max

      window.scrollTo({
        top,
        behavior: reduceMotion ? "auto" : "smooth",
      })

      // Any real user input during the smooth scroll hands control back immediately.
      const cancel = () => {
        window.scrollTo({ top: window.scrollY, behavior: "auto" })
        cleanup()
      }
      const cleanup = () => {
        window.removeEventListener("wheel", cancel)
        window.removeEventListener("touchstart", cancel)
        window.removeEventListener("keydown", cancel)
        navCancelRef.current = null
      }
      navCancelRef.current = cleanup
      window.addEventListener("wheel", cancel, { passive: true, once: true })
      window.addEventListener("touchstart", cancel, {
        passive: true,
        once: true,
      })
      window.addEventListener("keydown", cancel, { once: true })
      window.setTimeout(() => {
        if (navCancelRef.current === cleanup) cleanup()
      }, 1400)
    },
    [reduceMotion]
  )

  const onMarkers = useCallback((markers: MarkerScreen[]) => {
    const visual = visualRef.current
    if (!visual) return
    markerLayerRef.current?.setAttribute("data-positioned", "true")
    const width = visual.clientWidth
    const height = visual.clientHeight
    markers.forEach((marker, index) => {
      const element = markerRefs.current[index]
      if (!element) return
      const x = Math.min(
        Math.max(marker.x, 54),
        Math.max(54, width - 54)
      )
      const y = Math.min(Math.max(marker.y, 44), Math.max(44, height - 56))
      element.style.left = `${x}px`
      element.style.top = `${y}px`
      element.style.opacity = marker.visible ? "1" : "0"
    })
  }, [])

  const onStatus = useCallback((next: TerrainStatus) => {
    setStatus(next)
  }, [])

  return (
    <Section id="cara-kerja" className="tr-flow-section">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Cara kerja"
            title="Agent bekerja. Manusia memutuskan."
            description="Satu alur yang jelas dari sinyal pertama sampai keputusan yang tercatat."
          />
        </Reveal>
      </Container>

      <div ref={trackRef} className="tr-flow-track">
        <div ref={stageRef} className="tr-flow-sticky">
          <div className="tr-flow-stage">
            <div ref={visualRef} className="tr-flow-visual">
              <WorkflowTerrain
                progressRef={progressRef}
                mode={reduceMotion ? "static" : "webgl"}
                onMarkers={onMarkers}
                onStatus={onStatus}
              />

              <div
                ref={markerLayerRef}
                className="tr-flow-marker-layer"
                data-webgl={status === "webgl" ? "true" : "false"}
                aria-hidden="false"
              >
                {STEPS.map((step, index) => (
                  <button
                    key={step.stage}
                    ref={(element) => {
                      markerRefs.current[index] = element
                    }}
                    type="button"
                    className={`tr-flow-marker${index === activeIndex ? " is-active" : ""}`}
                    style={
                      status !== "webgl"
                        ? {
                            left: `clamp(54px, ${MARKER_FALLBACK[index][0]}%, calc(100% - 54px))`,
                            top: `${MARKER_FALLBACK[index][1]}%`,
                          }
                        : undefined
                    }
                    onClick={() => jumpToStage(index)}
                    aria-label={`Tahap ${step.stage}: ${step.title}, ${step.agent}`}
                    aria-current={index === activeIndex ? "step" : undefined}
                  >
                    <span className="tr-flow-marker-dot" aria-hidden="true">
                      <span className="tr-flow-marker-pulse" />
                      <span className="tr-flow-marker-pulse is-second" />
                      <span className="tr-flow-marker-core" />
                    </span>
                    <span className="tr-flow-marker-label">
                      <span className="tr-flow-marker-index">{step.stage}</span>
                      <span className="tr-flow-marker-name">{step.title}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="tr-flow-copy">
              <div className="tr-flow-copy-inner">
                <motion.div
                  key={activeIndex}
                  initial={
                    firstRenderRef.current
                      ? false
                      : { opacity: 0, y: reduceMotion ? 0 : 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.45, ease: easeOut }}
                >
                  <p className="tr-flow-stage-label">
                    <span>Tahap {STEPS[activeIndex].stage}</span>
                    {STEPS[activeIndex].agent}
                  </p>
                  <h3 className="tr-flow-title">{STEPS[activeIndex].title}</h3>
                  <p className="tr-flow-description">
                    {STEPS[activeIndex].description}
                  </p>
                </motion.div>

                <div className="tr-flow-nav">
                  <button
                    type="button"
                    className="tr-flow-nav-button"
                    onClick={() => jumpToStage(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label="Tahap sebelumnya"
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <span className="tr-flow-nav-count tabular-nums">
                    <span>{STEPS[activeIndex].stage}</span> / 04
                  </span>
                  <button
                    type="button"
                    className="tr-flow-nav-button"
                    onClick={() => jumpToStage(activeIndex + 1)}
                    disabled={activeIndex === STEPS.length - 1}
                    aria-label="Tahap berikutnya"
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Container className="tr-flow-stats-wrap">
        <Reveal delay={0.08}>
          <div className="tr-flow-stats">
            {impacts.map((impact, index) => (
              <div key={impact.label} className="tr-flow-stat">
                <StatValue
                  to={impact.to}
                  format={impact.format}
                  delay={index * 80}
                  reduced={Boolean(reduceMotion)}
                />
                <p className="tr-flow-stat-label">{impact.label}</p>
              </div>
            ))}
            <p className="tr-flow-stat-note">
              Ilustrasi simulasi untuk demo. Angka aktual mengikuti data dan
              kebijakan setiap organisasi.
            </p>
          </div>
        </Reveal>
      </Container>
    </Section>
  )
}
