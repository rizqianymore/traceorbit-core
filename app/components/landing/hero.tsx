import { useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import { Button } from "~/components/ui/button"
import { Container } from "~/components/landing/container"
import { FadeIn, Stagger, StaggerItem } from "~/components/landing/motion"

const metrics = [
  {
    label: "Agent aktif",
    value: "24/7",
    detail: "Memantau sinyal ekonomi",
  },
  {
    label: "Investigasi",
    value: "< 8 menit",
    detail: "Dari sinyal ke hipotesis",
  },
  {
    label: "Keputusan manusia",
    value: "100%",
    detail: "Agent tidak bertindak sendiri",
  },
  {
    label: "Akses platform",
    value: "Online",
    detail: "Lewat browser, tanpa instalasi",
  },
]

/*
 * Background footage: Pexels — "Bustling Jakarta Night Aerial View"
 * https://www.pexels.com/video/bustling-jakarta-night-aerial-view-39777951/
 * Lisensi Pexels (gratis, tanpa atribusi wajib).
 */
const videoSources = {
  wide: "/hero/jakarta-1080.mp4",
  narrow: "/hero/jakarta-720.mp4",
}

function HeroBackground() {
  const reduceMotion = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [enabled, setEnabled] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [source, setSource] = useState(videoSources.wide)

  useEffect(() => {
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string }
      }
    ).connection

    if (connection?.saveData) return

    // Jaringan lambat: cukup poster.
    if (connection?.effectiveType && /(^|-)3g$|2g/.test(connection.effectiveType))
      return

    // Perangkat kelas bawah: hindari video agar tetap ringan.
    if (
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4
    )
      return

    // Di layar kecil cukup poster: hemat data dan baterai.
    if (window.matchMedia("(max-width: 767px)").matches) return

    setSource(window.innerWidth < 1024 ? videoSources.narrow : videoSources.wide)

    // Tunda pemuatan video agar poster dan teks tampil lebih dulu.
    const timer = window.setTimeout(() => setEnabled(true), 600)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!enabled || reduceMotion) return

    const video = videoRef.current
    if (!video) return

    // Hemat resource: video hanya diputar saat hero terlihat.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void video.play().catch(() => {})
        } else {
          video.pause()
        }
      },
      { threshold: 0.15 }
    )

    observer.observe(video)

    return () => observer.disconnect()
  }, [enabled, reduceMotion])

  const showVideo = enabled && !reduceMotion

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <picture>
        <source
          type="image/webp"
          srcSet="/hero/jakarta-poster-640.webp 640w, /hero/jakarta-poster-1024.webp 1024w, /hero/jakarta-poster-1600.webp 1600w, /hero/jakarta-poster.webp 1920w"
          sizes="100vw"
        />
        <img
          src="/hero/jakarta-poster.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
      </picture>

      {showVideo ? (
        <video
          ref={videoRef}
          className={
            "absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 " +
            (playing ? "opacity-100" : "opacity-0")
          }
          src={source}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          onPlaying={() => setPlaying(true)}
        />
      ) : null}

      <div className="absolute inset-0 bg-background/70" />
      <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-background/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-background to-transparent" />
    </div>
  )
}

export function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <HeroBackground />

      <Container className="flex min-h-svh flex-col justify-center gap-10 pt-[calc(5rem+env(safe-area-inset-top))] pb-12 sm:gap-14 sm:pt-[calc(6rem+env(safe-area-inset-top))] sm:pb-16">
        <div className="flex flex-col gap-8">
          <FadeIn delay={0.06}>
            <h1 className="font-michroma max-w-4xl text-2xl leading-[1.2] font-medium tracking-normal break-words text-balance uppercase sm:text-3xl md:text-4xl lg:text-5xl">
              Agent bekerja. Manusia memutuskan.
            </h1>
          </FadeIn>

          <FadeIn delay={0.12}>
            <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">
              TraceOrbit membangun Phantom-9, ruang kerja agentic AI untuk
              ekonomi digital. Agent mengumpulkan data, menghubungkan transaksi
              dan entitas, lalu menyusun hipotesis. Manusia menyetujui tindakan
              sebelum dieksekusi.
            </p>
          </FadeIn>

          <FadeIn delay={0.18}>
            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              <Button size="lg" render={<a href="#kontak" />}>
                Coba Live Demo
              </Button>
              <a
                href="#platform"
                className="text-base font-medium hover:text-muted-foreground"
              >
                Lihat cara kerjanya
              </a>
            </div>
          </FadeIn>
        </div>

        <Stagger
          onMount
          delay={0.24}
          className="grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4"
        >
          {metrics.map((metric) => (
            <StaggerItem key={metric.label}>
              <dl className="flex flex-col gap-1">
                <dt className="text-base text-muted-foreground">
                  {metric.label}
                </dt>
                <dd className="text-xl font-medium tracking-tight sm:text-2xl">
                  {metric.value}
                </dd>
                <p className="text-base text-muted-foreground">{metric.detail}</p>
              </dl>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  )
}
