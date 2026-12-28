import { Database, Network, ShieldCheck } from "lucide-react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const capabilities = [
  {
    title: "Mengumpulkan & merapikan",
    description:
      "Menarik feed cuaca dan AQI di 21 kota dari Open-Meteo, gempa BMKG, posisi pesawat ADS-B, kerentanan CISA KEV, kurs ECB, kuotasi energi, serta RSS berita nasional dan global ke dalam satu snapshot live dengan waktu terbit WIB.",
    icon: Database,
  },
  {
    title: "Menghubungkan",
    description:
      "Memetakan keterkaitan antar lokasi kejadian, aset strategis, harga energi, kurs USD/IDR, dan risiko inflasi dalam bentuk connection map interaktif serta overlay taktis seperti ring risiko, sector, radar, dan koridor berpanah di peta.",
    icon: Network,
  },
  {
    title: "Merespons",
    description:
      "Menyusun hingga tiga rekomendasi langkah tindak lanjut berbasis bukti terbaru agar tim bisa mengambil keputusan lebih cepat. Setiap persetujuan, penolakan, dan feedback analis tercatat permanen di log audit Supabase.",
    icon: ShieldCheck,
  },
]

export function Capabilities() {
  return (
    <Section id="kapabilitas">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Kemampuan"
            title="Dari data terpisah menjadi keputusan yang jelas."
            description="Agent mengubah data mentah menjadi gambaran situasi yang bisa diperiksa dan ditindaklanjuti manusia."
          />
        </Reveal>

        <Stagger className="grid gap-6 md:grid-cols-3">
          {capabilities.map((capability) => {
            const Icon = capability.icon
            return (
              <StaggerItem key={capability.title} className="h-full">
                <article
                  className="flex h-full min-h-[19rem] flex-col justify-between bg-card p-6 sm:min-h-[21rem] sm:p-7"
                  style={{
                    clipPath: "polygon(0 0, 86% 0, 100% 14%, 100% 100%, 0 100%)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className="size-6 shrink-0 text-muted-foreground sm:size-7"
                      strokeWidth={1.5}
                    />
                    <h3 className="text-lg font-medium tracking-tight sm:text-xl">
                      {capability.title}
                    </h3>
                  </div>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {capability.description}
                  </p>
                </article>
              </StaggerItem>
            )
          })}
        </Stagger>

        <Reveal delay={0.08}>
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="relative aspect-[4/3] w-full overflow-hidden border border-border/60 bg-muted lg:col-span-4 lg:aspect-auto lg:min-h-80">
              <picture>
                <source
                  type="image/webp"
                  srcSet="/capabilities/control-room-portrait-600.webp 600w, /capabilities/control-room-portrait-800.webp 800w, /capabilities/control-room-portrait-1000.webp 1000w"
                  sizes="(max-width: 1023px) 100vw, 33vw"
                />
                <img
                  src="/capabilities/control-room-portrait.jpg"
                  alt="Seorang analis keamanan di ruang kendali dengan bendera Indonesia di latar belakang"
                  className="absolute inset-0 size-full object-cover object-center"
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <div className="pointer-events-none absolute inset-0 bg-background/10" />
            </div>

            <div className="flex flex-col justify-between gap-8 border border-border/60 bg-card p-6 sm:p-8 lg:col-span-8">
              <p className="max-w-3xl text-xl leading-snug font-medium tracking-tight text-balance sm:text-2xl lg:text-3xl">
                “Saat krisis keamanan, masalah terbesarnya bukan kurang data,
                tapi lambatnya menghubungkan data.”
              </p>

              <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
                  Data yang menumpuk tanpa hubungan hanya menambah kebisingan.
                  Phantom-9 menyatukan catatan jaringan, lokasi, dan jejak
                  transaksi ke dalam satu peta yang bisa dibaca. Agent menyusun
                  hipotesis dan langkah berikutnya; analis memeriksa lalu
                  memutuskan.
                </p>

                <div className="flex shrink-0 flex-col gap-1 sm:text-right">
                  <p className="text-base font-medium">Phantom-9</p>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    Ruang kendali dari TraceOrbit untuk keputusan yang tidak
                    bisa menunggu.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  )
}
