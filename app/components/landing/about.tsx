import {
  Banknote,
  Building2,
  Landmark,
  MonitorCheck,
  Radar,
  ShieldCheck,
  Siren,
  Zap,
} from "lucide-react"

import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Logo } from "~/components/landing/logo"
import { useMarqueeVisibility } from "~/components/landing/marquee"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const audiences = [
  {
    title: "Lembaga pemerintah",
    description:
      "Menyatukan data lintas instansi dalam satu tampilan. Keputusan jadi lebih cepat dan setiap langkah tercatat.",
    icon: Landmark,
    image: "/audience/government.webp",
    imageAlt: "Gedung pemerintah dengan kolom klasik",
  },
  {
    title: "Badan intelijen & pertahanan",
    description:
      "Memetakan aktor ancaman dan jaringan yang perlu diwaspadai. Pergerakan penting terlihat sebelum menjadi risiko.",
    icon: Radar,
    image: "/audience/intelligence.webp",
    imageAlt: "Radar dan antena di atas kapal perang",
  },
  {
    title: "Kepolisian & penegak hukum",
    description:
      "Menghubungkan bukti digital, lokasi, dan kronologi kejadian. Penyidikan jadi lebih terarah dan mudah dipertanggungjawabkan.",
    icon: ShieldCheck,
    image: "/audience/police.webp",
    imageAlt: "Petugas kepolisian berjaga di keramaian",
  },
  {
    title: "Perbankan & jasa keuangan",
    description:
      "Mendeteksi aliran dana mencurigakan dan pola transaksi lintas negara. Tim bisa bertindak sebelum kerugian membesar.",
    icon: Banknote,
    image: "/audience/finance.webp",
    imageAlt: "Layar grafik pasar keuangan",
  },
  {
    title: "Perusahaan swasta",
    description:
      "Melindungi aset, data pelanggan, dan operasi bisnis dari gangguan. Tim keamanan bekerja dengan gambaran yang sama.",
    icon: Building2,
    image: "/audience/private.webp",
    imageAlt: "Rapat tim di kantor modern",
  },
  {
    title: "Infrastruktur kritis & energi",
    description:
      "Memantau ancaman pada listrik, jaringan, dan layanan publik. Gangguan bisa dikenali lebih awal.",
    icon: Zap,
    image: "/audience/infrastructure.webp",
    imageAlt: "Menara transmisi listrik saat senja",
  },
  {
    title: "Analis keamanan",
    description:
      "Memilah peringatan dan menyelidiki insiden dalam satu ruang kerja. Fokus tetap pada ancaman yang paling penting.",
    icon: MonitorCheck,
    image: "/audience/analyst.webp",
    imageAlt: "Petugas keamanan memantau layar di ruang kendali",
  },
  {
    title: "Tim tanggap insiden",
    description:
      "Menghentikan serangan dengan langkah yang terukur. Setiap tindakan tercatat agar mudah diaudit.",
    icon: Siren,
    image: "/audience/incident.webp",
    imageAlt: "Tim di ruang kendali dengan peta dunia di layar besar",
  },
]

const founders = [
  { name: "Raka Rizqi", role: "Web developer", image: "/founders/1.webp" },
  { name: "Nama", role: "Peran", image: "/founders/2.webp" },
  { name: "Nama", role: "Peran", image: "/founders/3.webp" },
  { name: "Nama", role: "Peran", image: "/founders/4.webp" },
]

export function About() {
  const { ref: marqueeRef, visible: marqueeVisible } = useMarqueeVisibility()

  return (
    <>
      <Section id="tentang">
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-7">
              <div className="flex max-w-3xl flex-col gap-4">
                <p className="text-base text-muted-foreground">Tentang</p>
                <h2 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
                  Apa itu TraceOrbit?
                </h2>
                <p className="text-pretty leading-relaxed text-muted-foreground">
                  TraceOrbit adalah perusahaan keamanan siber. Kami membangun
                  Phantom-9, ruang kerja agentic AI untuk ekonomi digital. Agent
                  mengumpulkan catatan jaringan, transaksi, lokasi, dan data
                  publik, lalu menghubungkannya menjadi hipotesis yang bisa
                  diperiksa. Analis tetap memegang keputusan akhir sebelum
                  tindakan dijalankan.
                </p>
                <p className="text-base text-muted-foreground">
                  Phantom-9 dikembangkan sebagai prototipe demo untuk GDGoC
                  Catalyst 2026.
                </p>
              </div>
            </Reveal>

            {/* Wordmark besar sebagai penyeimbang teks Tentang. */}
            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="flex items-center justify-center py-4">
                <Logo className="text-2xl sm:text-4xl lg:text-5xl" />
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      <Section id="pembuat">
        <Container className="flex flex-col gap-10">
          <Reveal>
            <SectionHeading
              eyebrow="Pembuat"
              title="Tim di balik TraceOrbit."
              description="Tim kecil yang merancang, membangun, dan menguji prototipe ini."
            />
          </Reveal>

          <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {founders.map((founder) => (
              <StaggerItem key={founder.image}>
                <figure className="flex min-w-0 flex-col gap-2.5">
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[1rem] border border-border/60 bg-muted">
                    <img
                      src={founder.image}
                      alt=""
                      className="absolute inset-0 size-full object-cover object-top"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <figcaption className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-base font-medium">
                      {founder.name}
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {founder.role}
                    </span>
                  </figcaption>
                </figure>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </Section>

      <Section id="untuk-siapa">
        <Container>
          <Reveal>
            <div className="flex max-w-2xl flex-col gap-3">
              <p className="text-base text-muted-foreground">Untuk siapa</p>
              <h2 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
                Dipakai lintas instansi, dari pemerintah sampai swasta.
              </h2>
              <p className="text-pretty leading-relaxed text-muted-foreground">
                Setiap organisasi punya data, risiko, dan aturan yang berbeda.
                Phantom-9 menyesuaikan diri tanpa memperlambat analisis.
              </p>
            </div>
          </Reveal>
        </Container>

        <Reveal delay={0.08} className="mt-10">
          <div
            ref={marqueeRef}
            className={`marquee${marqueeVisible ? "" : " marquee-paused"}`}
          >
            <div className="marquee-track">
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="marquee-group"
                  aria-hidden={copy === 1 ? true : undefined}
                >
                  {audiences.map((audience) => {
                    const Icon = audience.icon

                    return (
                      <Card
                        key={audience.title}
                        className="flex w-[19rem] shrink-0 flex-col gap-5 p-4 sm:w-[22rem] sm:p-5"
                      >
                        <div className="flex flex-1 flex-col justify-between gap-4 px-1 pt-1 sm:px-2 sm:pt-2">
                          <div className="flex items-center gap-3">
                            <Icon
                              className="size-7 shrink-0 text-muted-foreground sm:size-8"
                              strokeWidth={1.5}
                            />
                            <h3 className="text-lg font-medium tracking-tight">
                              {audience.title}
                            </h3>
                          </div>
                          <p className="text-base leading-relaxed text-muted-foreground">
                            {audience.description}
                          </p>
                        </div>

                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1rem] border border-border/60 bg-muted">
                          <img
                            src={audience.image}
                            alt={audience.imageAlt}
                            className="absolute inset-0 h-full w-full object-cover"
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                          />
                          <div className="absolute inset-0 bg-background/30" />
                        </div>
                      </Card>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </Section>
    </>
  )
}
