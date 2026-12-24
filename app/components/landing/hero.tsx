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

export function Hero() {
  return (
    <section
      id="top"
      className="tr-grain tr-hero relative isolate overflow-hidden bg-[#101010]"
    >
      <div
        aria-hidden="true"
        className="tr-hero-backdrop pointer-events-none absolute inset-0 select-none"
      >
        <div className="tr-hero-map">
          <img src="/landing/world-map.svg" alt="" draggable={false} />
        </div>

        <div className="tr-hero-photo">
          <picture>
            <source
              type="image/webp"
              srcSet="/hero/jakarta-poster-640.webp 640w, /hero/jakarta-poster-1024.webp 1024w, /hero/jakarta-poster-1600.webp 1600w, /hero/jakarta-poster.webp 1920w"
              sizes="100vw"
            />
            <img
              src="/hero/jakarta-poster.jpg"
              alt=""
              className="tr-hero-photo-img"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </div>

        <div className="tr-hero-scrim" />
      </div>

      <Container className="relative z-10 flex flex-col items-center gap-10 pt-[calc(7rem+env(safe-area-inset-top))] pb-10 text-center sm:gap-12 sm:pt-[calc(8rem+env(safe-area-inset-top))] sm:pb-14 lg:pt-[calc(8.5rem+env(safe-area-inset-top))]">
        <div className="flex w-full flex-col items-center gap-6 sm:gap-7">
          <FadeIn delay={0.06} className="w-full">
            <h1 className="font-michroma w-full text-[clamp(1rem,4.5vw,1.5rem)] leading-[1.2] font-medium tracking-normal break-words text-balance text-foreground uppercase sm:text-3xl md:text-4xl lg:text-5xl">
              <span className="block">Agent bekerja.</span>
              <span className="block">Manusia memutuskan.</span>
            </h1>
          </FadeIn>

          <FadeIn delay={0.12} className="w-full">
            <p className="mx-auto max-w-3xl text-pretty text-base leading-relaxed text-muted-foreground">
              TraceOrbit membangun Phantom-9, ruang kerja agentic AI untuk
              ekonomi digital. Agent mengumpulkan data, menghubungkan transaksi
              dan entitas, lalu menyusun hipotesis. Manusia menyetujui tindakan
              sebelum dieksekusi.
            </p>
          </FadeIn>

          <FadeIn delay={0.18} className="w-full">
            <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Button
                size="lg"
                nativeButton={false}
                className="tr-btn w-full sm:w-auto"
                render={<a href="#kontak" />}
              >
                Coba Live Demo
              </Button>
              <a href="#platform" className="tr-cta-secondary w-full sm:w-auto">
                Lihat cara kerjanya
              </a>
            </div>
          </FadeIn>
        </div>

        <Stagger
          onMount
          delay={0.28}
          className="grid w-full grid-cols-1 border-t border-l border-border/60 min-[360px]:grid-cols-2 lg:grid-cols-4"
        >
          {metrics.map((metric) => (
            <StaggerItem key={metric.label} className="h-full">
              <dl className="flex h-full flex-col gap-1.5 border-r border-b border-border/60 p-4 text-left sm:p-5">
                <dt className="text-sm text-muted-foreground">
                  {metric.label}
                </dt>
                <dd className="order-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:order-none sm:text-3xl">
                  {metric.value}
                </dd>
                <dd className="order-3 text-sm leading-relaxed text-muted-foreground">
                  {metric.detail}
                </dd>
              </dl>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  )
}
