import { useRef, useState } from "react"
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { Container } from "~/components/landing/container"

export type AudienceItem = {
  title: string
  description: string
  icon: LucideIcon
  image: string
  imageAlt: string
  imagePosition?: string
}

const PANEL_STEP = 0.94
const MAX_VISIBLE = 2.5

function wrapIndex(value: number, length: number) {
  return ((value % length) + length) % length
}

function wrapFloat(value: number, length: number) {
  const half = length / 2
  return ((((value + half) % length) + length) % length) - half
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

function panelTransform(relative: number) {
  const abs = Math.min(Math.abs(relative), 2)
  let y: number
  let z: number
  let scale: number

  if (abs <= 1) {
    y = 16 - 10 * abs
    z = 16 * abs
    scale = 0.9 + 0.04 * abs
  } else {
    const t = abs - 1
    y = 6 - 10 * t
    z = 16 + 14 * t
    scale = 0.94 + 0.03 * t
  }

  const opacity =
    Math.abs(relative) <= 2
      ? 1
      : Math.max(0, 1 - (Math.abs(relative) - 2) / (MAX_VISIBLE - 2))

  return {
    transform: `translate(-50%, -50%) translateX(${relative * PANEL_STEP * 100}%) translateY(${y}px) translateZ(${z}px) rotateY(${relative * -12}deg) scale(${scale})`,
    opacity,
    zIndex: Math.round(30 - Math.abs(relative) * 10),
  }
}

export function AudienceCarousel({ items }: { items: AudienceItem[] }) {
  const total = items.length
  const [active, setActive] = useState(0)
  const [drag, setDrag] = useState<{ px: number; stepPx: number } | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    pointerId: number
    startX: number
    startY: number
    stepPx: number
    lastDx: number
    locked: boolean
    pointerType: string
  } | null>(null)

  const stepForStage = () => {
    const panel = stageRef.current?.querySelector<HTMLElement>(".tr-aud-panel")
    return (panel?.offsetWidth ?? 220) * PANEL_STEP
  }

  const moveBy = (delta: number) => {
    setActive((previous) => wrapIndex(previous + delta, total))
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return
    const stage = stageRef.current
    if (!stage) return

    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      stepPx: stepForStage(),
      lastDx: 0,
      locked: false,
      pointerType: event.pointerType,
    }

    if (event.pointerType === "mouse") {
      try {
        stage.setPointerCapture(event.pointerId)
      } catch {
        // Pointer capture is best-effort; dragging still works inside the stage.
      }
    }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return

    const dx = event.clientX - current.startX
    const dy = event.clientY - current.startY

    if (!current.locked) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return
      if (current.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null
        return
      }
      current.locked = true
    }

    current.lastDx = dx
    setDrag({ px: dx, stepPx: current.stepPx })
  }

  const finishGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    gesture.current = null

    if (current.locked && event.type !== "pointercancel") {
      const steps = Math.round(-current.lastDx / current.stepPx)
      if (steps !== 0) moveBy(steps)
    }
    setDrag(null)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      moveBy(-1)
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      moveBy(1)
    }
  }

  const shift = drag ? drag.px / drag.stepPx : 0

  return (
    <div className="tr-aud-carousel">
      <div
        ref={stageRef}
        className={`tr-aud-stage${drag ? " is-dragging" : ""}`}
        role="group"
        aria-roledescription="carousel"
        aria-label="Galeri sektor audiens"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        onLostPointerCapture={finishGesture}
        onKeyDown={handleKeyDown}
      >
        {items.map((item, index) => {
          const relative = wrapFloat(index - active + shift, total)
          const style = panelTransform(relative)

          return (
            <figure
              key={item.title}
              className="tr-aud-panel"
              style={style}
              aria-hidden={index !== active ? true : undefined}
            >
              <img
                src={item.image}
                alt={item.imageAlt}
                style={{ objectPosition: item.imagePosition ?? "50% 50%" }}
                loading="eager"
                decoding="async"
                draggable={false}
              />
            </figure>
          )
        })}
      </div>

      <Container>
        <div className="tr-aud-caption">
          <div className="tr-aud-details" aria-live="polite">
            {items.map((item, index) => {
              const Icon = item.icon
              const isActive = index === active

              return (
                <div
                  key={item.title}
                  className={`tr-aud-detail${isActive ? " is-active" : ""}`}
                  aria-hidden={isActive ? undefined : true}
                >
                  <div className="tr-aud-detail-head">
                    <span className="tr-aud-icon" aria-hidden="true">
                      <Icon strokeWidth={1.5} />
                    </span>
                    <h3>{item.title}</h3>
                  </div>
                  <p>{item.description}</p>
                </div>
              )
            })}
          </div>

          <div className="tr-aud-controls">
            <div className="tr-aud-count" aria-live="polite">
              {pad(active + 1)} <span>/ {pad(total)}</span>
            </div>
            <div className="tr-aud-progress" aria-hidden="true">
              <span style={{ width: `${((active + 1) / total) * 100}%` }} />
            </div>
            <div className="tr-aud-buttons">
              <button
                type="button"
                className="tr-aud-btn"
                aria-label="Sektor sebelumnya"
                onClick={() => moveBy(-1)}
              >
                <ArrowLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className="tr-aud-btn"
                aria-label="Sektor berikutnya"
                onClick={() => moveBy(1)}
              >
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </Container>
    </div>
  )
}
