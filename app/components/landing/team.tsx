import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import type { PointerEvent as ReactPointerEvent } from "react"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal } from "~/components/landing/motion"

type FounderPhotoAsset = {
  src: string
  aspect: number
  position?: string
}

type Founder = {
  name: string
  role: string
  tools: string[]
  photos: FounderPhotoAsset[]
}

// Hanya foto profil terverifikasi milik masing-masing anggota yang tersedia.
// Slot foto mengikuti pola A-A-A sampai foto tambahan orang yang sama masuk.
const founders: Founder[] = [
  {
    name: "Raka Rizqi",
    role: "Backend, Database & AI",
    tools: ["Node.js", "Superbase", "OpenAI-compatible API"],
    photos: [{ src: "/founders/1.webp", aspect: 607 / 911, position: "50% 50%" }],
  },
  {
    name: "Josua Fransisco",
    role: "Tech Lead & DevOps",
    tools: ["Docker", "Node.js", "React Router SSR"],
    photos: [{ src: "/founders/2.webp", aspect: 1280 / 960, position: "50% 68%" }],
  },
  {
    name: "Arjuna Pratama Wibowo",
    role: "UI/UX, Frontend & CMS",
    tools: ["React", "Tailwind CSS", "Motion"],
    photos: [{ src: "/founders/3.webp", aspect: 864 / 1296, position: "100% 50%" }],
  },
  {
    name: "Victor Dominicus",
    role: "SEO, Performance & QA",
    tools: ["TypeScript", "Vite", "React Router"],
    photos: [{ src: "/founders/4.webp", aspect: 960 / 1280, position: "50% 50%" }],
  },
]

const DESKTOP_QUERY = "(min-width: 1024px)"

function subscribeDesktop(callback: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY)
  media.addEventListener("change", callback)
  return () => media.removeEventListener("change", callback)
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches
}

function getDesktopServerSnapshot() {
  return true
}

function useIsDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  )
}

// Tiga slot unik: A-B-C untuk tiga foto, A-B-A untuk dua, A-A-A untuk satu.
function photoSlots(founder: Founder): Array<FounderPhotoAsset | null> {
  const { photos } = founder
  if (photos.length === 0) return [null, null, null]
  if (photos.length === 1) return [photos[0], photos[0], photos[0]]
  if (photos.length === 2) return [photos[0], photos[1], photos[0]]
  return [photos[0], photos[1], photos[2]]
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
}

function clamp(value: number) {
  return Math.max(-1, Math.min(1, value))
}

function FounderPhoto({
  founder,
  photo,
  slot,
  interactive,
  hovered,
  onHover,
  onLeave,
  reduceMotion,
}: {
  founder: Founder
  photo: FounderPhotoAsset | null
  slot: number
  interactive: boolean
  hovered: boolean
  onHover: () => void
  onLeave: () => void
  reduceMotion: boolean
}) {
  const rectRef = useRef<DOMRect | null>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 320, damping: 28, mass: 0.5 })
  const y = useSpring(rawY, { stiffness: 320, damping: 28, mass: 0.5 })

  useEffect(() => {
    if (!interactive || reduceMotion) {
      rectRef.current = null
      rawX.set(0)
      rawY.set(0)
    }
  }, [interactive, reduceMotion, rawX, rawY])

  const canTrack = (pointerType: string) =>
    interactive && !reduceMotion && pointerType !== "touch"

  const handleEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canTrack(event.pointerType)) return
    rectRef.current = event.currentTarget.getBoundingClientRect()
    onHover()
  }

  const handleMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canTrack(event.pointerType)) return
    const rect = rectRef.current ?? event.currentTarget.getBoundingClientRect()
    rectRef.current = rect
    const nx = clamp(
      (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
    )
    const ny = clamp(
      (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
    )
    rawX.set(nx * 5)
    rawY.set(ny * 9)
  }

  const handleLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return
    rectRef.current = null
    rawX.set(0)
    rawY.set(0)
    onLeave()
  }

  const lifted = hovered && interactive && !reduceMotion

  return (
    <div
      className={`tr-team-slot${hovered ? " is-hovered" : ""}`}
      data-slot={slot}
      onPointerEnter={handleEnter}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <motion.div
        className="tr-team-photo-lift"
        animate={lifted ? { y: -16, scale: 1.035 } : { y: 0, scale: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 420, damping: 32, mass: 0.7 }
        }
      >
        <motion.div className="tr-team-photo-shift" style={{ x, y }}>
          <div
            className="tr-team-frame"
            style={{ aspectRatio: photo?.aspect ?? "3 / 4" }}
          >
            {photo ? (
              <img
                src={photo.src}
                alt=""
                className="tr-team-img"
                style={{ objectPosition: photo.position ?? "50% 50%" }}
                loading="eager"
                decoding="async"
                draggable={false}
              />
            ) : (
              <span className="tr-team-fallback" aria-hidden="true">
                {initials(founder.name)}
              </span>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}

function FounderCard({
  founder,
  index,
  active,
  isDesktop,
  onActivate,
  onToggle,
}: {
  founder: Founder
  index: number
  active: boolean
  isDesktop: boolean
  onActivate: () => void
  onToggle: () => void
}) {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null)
  const reduceMotion = useReducedMotion() ?? false

  useEffect(() => {
    if (!active) setHoveredSlot(null)
  }, [active])

  const header = `team-header-${index}`
  const panel = `team-panel-${index}`
  const isWide = (founder.photos[0]?.aspect ?? 1) > 1

  const indexLabel = `[0${index + 1}]`

  return (
    <article
      className={`tr-team-card ${active ? "is-active" : "is-compact"}${
        isWide ? " is-wide" : ""
      }`}
      data-team-index={index}
      data-active={active ? "true" : "false"}
    >
      <button
        id={header}
        type="button"
        className="tr-team-header"
        aria-expanded={active}
        aria-controls={panel}
        onClick={isDesktop ? onActivate : onToggle}
        onFocus={isDesktop ? onActivate : undefined}
      >
        <span className="tr-team-tab">
          <span className="tr-team-tab-label">
            {indexLabel} {founder.role}
          </span>
        </span>
        <span className="tr-team-name">{founder.name}</span>
      </button>

      <div
        id={panel}
        className="tr-team-panel"
        role="region"
        aria-labelledby={header}
        aria-hidden={!isDesktop && !active ? true : undefined}
      >
        <div className="tr-team-panel-inner">
          <div className="tr-team-stage">
            {photoSlots(founder).map((photo, slot) => (
              <FounderPhoto
                key={`${founder.name}-slot-${slot}`}
                founder={founder}
                photo={photo}
                slot={slot}
                interactive={active}
                hovered={hoveredSlot === slot}
                onHover={() => setHoveredSlot(slot)}
                onLeave={() =>
                  setHoveredSlot((current) =>
                    current === slot ? null : current
                  )
                }
                reduceMotion={reduceMotion}
              />
            ))}
          </div>
          <ul className="tr-team-tools" aria-label="Tools yang relevan">
            {founder.tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  )
}

export function Team() {
  const isDesktop = useIsDesktop()
  const [active, setActive] = useState<number | null>(null)
  const lastSwitchPoint = useRef<{ x: number; y: number } | null>(null)
  const lastPointerPoint = useRef<{ x: number; y: number } | null>(null)

  // Mobile: tap membuka/menutup card; desktop: hover mengaktifkan card.
  const current = active

  const activateOnHover = (index: number, point: { x: number; y: number }) => {
    if (!isDesktop || index === current) return
    // Perubahan lebar bisa memunculkan pointermove sintetis di titik yang sama.
    const last = lastSwitchPoint.current
    if (
      last &&
      Math.hypot(point.x - last.x, point.y - last.y) < 6
    ) {
      return
    }
    lastSwitchPoint.current = point
    setActive(index)
  }

  const handleListPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDesktop || event.pointerType === "touch") return
    const point = { x: event.clientX, y: event.clientY }
    const previous = lastPointerPoint.current
    if (
      previous &&
      Math.hypot(point.x - previous.x, point.y - previous.y) < 1
    ) {
      return
    }
    lastPointerPoint.current = point
    const target = event.target as Element | null
    const card = target?.closest<HTMLElement>("[data-team-index]")
    if (!card) {
      // Cursor di celah antar-card: tutup semua card.
      if (current !== null) {
        lastSwitchPoint.current = point
        setActive(null)
      }
      return
    }
    const index = Number(card.dataset.teamIndex)
    activateOnHover(index, point)
  }

  const handleListPointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    lastSwitchPoint.current = null
    lastPointerPoint.current = null
    if (!isDesktop || event.pointerType === "touch") return
    setActive(null)
  }

  const handleToggle = (index: number) => {
    setActive((previous) => (previous === index ? null : index))
  }

  return (
    <Section id="pembuat">
      <Container className="flex flex-col gap-10">
        <Reveal>
          <SectionHeading
            eyebrow="Pembuat"
            title="Tim di balik TraceOrbit."
            description="Tim kecil yang merancang, membangun, dan menguji prototipe ini."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div
            className="tr-team-list"
            style={{
              gridTemplateColumns: founders
                .map((_, index) =>
                  current === null
                    ? "0.25fr"
                    : index === current
                      ? "0.46fr"
                      : "0.18fr"
                )
                .join(" "),
            }}
            onPointerMove={handleListPointerMove}
            onPointerLeave={handleListPointerLeave}
          >
            {founders.map((founder, index) => (
              <FounderCard
                key={founder.name}
                founder={founder}
                index={index}
                active={current === index}
                isDesktop={isDesktop}
                onActivate={() => setActive(index)}
                onToggle={() => handleToggle(index)}
              />
            ))}
          </div>
        </Reveal>
      </Container>
    </Section>
  )
}
