import { Database, Network, ShieldCheck } from "lucide-react"

import { Card } from "~/components/landing/card"
import { Container, Section, SectionHeading } from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"
/*
 * Foto kartu: Pexels — "Security control room with a diverse team monitoring
 * live surveillance feeds" (30481728). Lisensi Pexels, gratis tanpa atribusi.
 * https://www.pexels.com/photo/security-control-room-with-diverse-team-monitoring-30481728/
 */
const capabilities = [
  {
    title: "Mengumpulkan & merapikan",
    description:
      "Menarik data dari catatan sistem, sensor lapangan, dan sumber luar ke dalam satu garis waktu yang rapi.",
    icon: Database,
  },
  {
    title: "Menghubungkan",
    description:
      "Menampilkan hubungan tersembunyi antara alamat IP mencurigakan, akun, lokasi, dan aset penting Anda.",
    icon: Network,
  },
  {
    title: "Merespons",
    description:
      "Menyiapkan langkah pengamanan, mengirim peringatan ke tim, dan mencatat semua tindakan. Eksekusi menunggu persetujuan manusia.",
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

        {/*
         * Bento: tiga langkah di baris atas, lalu foto tinggi + kutipan.
         * md memakai 3 kolom (1:1:1 / 1:2), lg memakai 12 kolom (3:3:3:3
         * dengan foto setinggi dua baris).
         */}
        <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-12">
          {capabilities.map((capability) => {
            const Icon = capability.icon
            return (
              <StaggerItem
                key={capability.title}
                className="md:col-span-1 lg:col-span-3"
              >
                <Card className="flex h-full flex-col gap-4 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <Icon
                      className="size-6 shrink-0 text-muted-foreground sm:size-7"
                      strokeWidth={1.5}
                    />
                    <h3 className="text-lg font-medium tracking-tight">
                      {capability.title}
                    </h3>
                  </div>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {capability.description}
                  </p>
                </Card>
              </StaggerItem>
            )
          })}

          <StaggerItem className="md:col-span-1 lg:col-span-3 lg:row-span-2">
            <Card className="h-full overflow-hidden rounded-[1rem]">
              <div className="relative h-full min-h-64 w-full bg-muted">
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/capabilities/control-room-portrait-600.webp 600w, /capabilities/control-room-portrait-800.webp 800w, /capabilities/control-room-portrait-1000.webp 1000w"
                    sizes="(max-width: 767px) 100vw, (max-width: 1023px) 33vw, 25vw"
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
            </Card>
          </StaggerItem>

          <StaggerItem className="md:col-span-2 lg:col-span-9">
            <Card className="flex h-full flex-col justify-between gap-8 p-6 sm:p-8">
              <p className="max-w-3xl text-xl leading-snug font-medium tracking-tight text-balance sm:text-2xl">
                “Saat krisis keamanan, masalah terbesarnya bukan kurang data —
                tapi lambatnya menghubungkan data.”
              </p>

              <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
                  Data yang menumpuk tanpa hubungan hanya menambah kebisingan.
                  Phantom-9 menyatukan catatan jaringan, lokasi, dan jejak
                  transaksi ke dalam satu peta yang bisa dibaca. Agent menyusun
                  hipotesis dan langkah berikutnya; analis memeriksa lalu
                  memutuskan.
                </p>

                <div className="flex shrink-0 flex-col gap-1 sm:text-right">
                  <p className="text-base font-medium">Phantom-9</p>
                  <p className="text-base text-muted-foreground">
                    Ruang kendali dari TraceOrbit untuk keputusan yang tidak
                    bisa menunggu.
                  </p>
                </div>
              </div>
            </Card>
          </StaggerItem>
        </Stagger>
      </Container>
    </Section>
  )
}
