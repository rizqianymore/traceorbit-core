import { useCallback, useEffect, useRef, useState } from "react"
import {
  BrainCircuit,
  Layers,
  Orbit,
  ShieldCheck,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import {
  AgentStack3D,
  type AgentId,
} from "~/components/landing/agent-stack-3d"
import { Container, Section } from "~/components/landing/container"
import { easeOut } from "~/components/landing/motion"

const HOVER_DELAY = 90

const agents: Array<{
  id: AgentId
  name: string
  role: string
  description: string
  icon: typeof Orbit
}> = [
  {
    id: "orbit-core",
    name: "Orbit Core",
    role: "Agent data",
    description:
      "Mengumpulkan catatan jaringan, transaksi, lokasi, dan daftar ancaman, lalu menghubungkannya dalam satu tampilan yang siap dianalisis.",
    icon: Orbit,
  },
  {
    id: "trace-ai",
    name: "Trace AI",
    role: "Agent investigasi",
    description:
      "Menemukan pola tersembunyi, menghubungkan pelaku, menyusun hipotesis, dan menunjukkan tingkat keyakinan sebelum diambil keputusan.",
    icon: BrainCircuit,
  },
  {
    id: "sentinel",
    name: "Sentinel",
    role: "Agent respons",
    description:
      "Menyiapkan tindakan seperti blokir atau eskalasi. Aksi berisiko hanya berjalan setelah analis menyetujuinya.",
    icon: ShieldCheck,
  },
  {
    id: "atlas",
    name: "Atlas",
    role: "Orkestrasi agent",
    description:
      "Menjalankan Phantom-9 sepenuhnya di cloud, mengatur koordinasi antar-agent, hak akses, dan jejak audit.",
    icon: Layers,
  },
]

export function Platforms() {
  const [activeId, setActiveId] = useState<AgentId>("trace-ai")
  const reduceMotion = useReducedMotion()
  const timerRef = useRef<number | null>(null)
  const pendingRef = useRef<AgentId | null>(null)
  const accordionRef = useRef<HTMLDivElement>(null)
  const descRefs = useRef<Array<HTMLParagraphElement | null>>([])

  // Reserve the tallest description's height so switching agents never moves the next section.
  useEffect(() => {
    const accordion = accordionRef.current
    if (!accordion) return

    const measure = () => {
      const descriptions = descRefs.current.filter(
        (el): el is HTMLParagraphElement => el !== null
      )
      // Ignore the reserved height while measuring so it can shrink on wider layouts.
      for (const el of descriptions) el.style.minHeight = "0px"
      let tallest = 0
      for (const el of descriptions) {
        tallest = Math.max(tallest, el.offsetHeight)
      }
      for (const el of descriptions) el.style.minHeight = ""
      if (tallest > 0) {
        accordion.style.setProperty("--tr-agent-panel-h", `${tallest}px`)
      }
    }

    measure()
    const observer = new ResizeObserver(measure)
    for (const el of descRefs.current) {
      if (el) observer.observe(el)
    }
    void document.fonts?.ready.then(measure)
    return () => observer.disconnect()
  }, [])

  const cancelPending = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    pendingRef.current = null
  }, [])

  useEffect(() => cancelPending, [cancelPending])

  const selectAgent = useCallback(
    (id: AgentId) => {
      cancelPending()
      setActiveId(id)
    },
    [cancelPending]
  )

  const scheduleAgent = useCallback(
    (id: AgentId) => {
      if (id === activeId) {
        cancelPending()
        return
      }
      if (pendingRef.current === id) return
      cancelPending()
      pendingRef.current = id
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        pendingRef.current = null
        setActiveId(id)
      }, HOVER_DELAY)
    },
    [activeId, cancelPending]
  )

  const fadeUp = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 15 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: easeOut },
    },
  }

  const listVariants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.07,
        delayChildren: reduceMotion ? 0 : 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 12 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.42, ease: easeOut },
    },
  }

  return (
    <Section id="platform" className="tr-agents-section">
      <Container>
        <div className="tr-agents-layout" onPointerLeave={cancelPending}>
          <div className="tr-agents-visual">
            <AgentStack3D
              activeId={activeId}
              onHoverAgent={scheduleAgent}
            />
          </div>

          <div className="tr-agents-header">
            <motion.p
              className="tr-agents-eyebrow"
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "0px 0px -80px 0px" }}
            >
              <span aria-hidden="true" className="tr-agents-eyebrow-line" />
              PHANTOM-9
            </motion.p>
            <motion.h2
              className="tr-agents-heading"
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "0px 0px -80px 0px" }}
            >
              Arsitektur agent
            </motion.h2>
          </div>

          <motion.div
            ref={accordionRef}
            className="tr-agents-accordion"
            variants={listVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "0px 0px -80px 0px" }}
          >
            {agents.map((agent, index) => {
              const Icon = agent.icon
              const active = agent.id === activeId
              const panelId = `agent-panel-${agent.id}`
              const triggerId = `agent-trigger-${agent.id}`

              return (
                <motion.div
                  key={agent.id}
                  className={`tr-agent-row${active ? " is-active" : ""}`}
                  variants={itemVariants}
                  onPointerMove={(event) => {
                    if (event.pointerType === "mouse") {
                      scheduleAgent(agent.id)
                    }
                  }}
                  onPointerLeave={() => {
                    if (pendingRef.current === agent.id) cancelPending()
                  }}
                >
                  <button
                    type="button"
                    id={triggerId}
                    className="tr-agent-trigger"
                    aria-expanded={active}
                    aria-controls={panelId}
                    onClick={() => selectAgent(agent.id)}
                    onFocus={() => selectAgent(agent.id)}
                  >
                    <span className="tr-agent-icon" aria-hidden="true">
                      <Icon strokeWidth={1.5} />
                    </span>
                    <span className="tr-agent-copy">
                      <span className="tr-agent-name">{agent.name}</span>
                      <span className="tr-agent-role">{agent.role}</span>
                    </span>
                    <span className="tr-agent-toggle" aria-hidden="true">
                      <span />
                      <span />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!active}
                    className="tr-agent-panel"
                  >
                    <div className="tr-agent-panel-inner">
                      <p
                        ref={(el) => {
                          descRefs.current[index] = el
                        }}
                        className="tr-agent-description"
                      >
                        {agent.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        </div>
      </Container>
    </Section>
  )
}
