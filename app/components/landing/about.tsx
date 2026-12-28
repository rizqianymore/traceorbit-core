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

import { AudienceCarousel } from "~/components/landing/audience-carousel"
import { Container, Section } from "~/components/landing/container"
import { Logo } from "~/components/landing/logo"
import { Reveal } from "~/components/landing/motion"
import { Team } from "~/components/landing/team"

const audiences = [
  {
    title: "Lembaga pemerintah",
    description:
      "Menggabungkan data cuaca, kebencanaan, dan berita wilayah dalam satu peta, lengkap dengan log audit setiap keputusan.",
    icon: Landmark,
    image: "/audience/government.webp",
    imageAlt: "Gedung pemerintah dengan kolom klasik",
    imagePosition: "50% 42%",
  },
  {
    title: "Badan intelijen & pertahanan",
    description:
      "Memetakan aktor ancaman dan jaringan yang perlu diwaspadai. Pergerakan penting terlihat sebelum menjadi risiko.",
    icon: Radar,
    image: "/audience/intelligence.webp",
    imageAlt: "Radar dan antena di atas kapal perang",
    imagePosition: "50% 45%",
  },
  {
    title: "Kepolisian & penegak hukum",
    description:
      "Menghubungkan bukti digital, lokasi, dan kronologi kejadian. Penyidikan jadi lebih terarah dan mudah dipertanggungjawabkan.",
    icon: ShieldCheck,
    image: "/audience/police.webp",
    imageAlt: "Petugas kepolisian berjaga di keramaian",
    imagePosition: "52% 42%",
  },
  {
    title: "Perbankan & jasa keuangan",
    description:
      "Mendeteksi aliran dana mencurigakan dan pola transaksi lintas negara. Tim bisa bertindak sebelum kerugian membesar.",
    icon: Banknote,
    image: "/audience/finance.webp",
    imageAlt: "Layar grafik pasar keuangan",
    imagePosition: "50% 50%",
  },
  {
    title: "Perusahaan swasta",
    description:
      "Melindungi aset, data pelanggan, dan operasi bisnis dari gangguan. Tim keamanan bekerja dengan gambaran yang sama.",
    icon: Building2,
    image: "/audience/private.webp",
    imageAlt: "Rapat tim di kantor modern",
    imagePosition: "52% 45%",
  },
  {
    title: "Infrastruktur kritis & energi",
    description:
      "Memantau ancaman pada listrik, jaringan, dan layanan publik. Gangguan bisa dikenali lebih awal.",
    icon: Zap,
    image: "/audience/infrastructure.webp",
    imageAlt: "Menara transmisi listrik saat senja",
    imagePosition: "50% 45%",
  },
  {
    title: "Analis keamanan",
    description:
      "Memilah peringatan dan menyelidiki insiden dalam satu ruang kerja. Fokus tetap pada ancaman yang paling penting.",
    icon: MonitorCheck,
    image: "/audience/analyst.webp",
    imageAlt: "Petugas keamanan memantau layar di ruang kendali",
    imagePosition: "42% 50%",
  },
  {
    title: "Tim tanggap insiden",
    description:
      "Menghentikan serangan dengan langkah yang terukur. Setiap tindakan tercatat agar mudah diaudit.",
    icon: Siren,
    image: "/audience/incident.webp",
    imageAlt: "Tim di ruang kendali dengan peta dunia di layar besar",
    imagePosition: "50% 45%",
  },
]

export function About() {
  return (
    <>
      <Section id="tentang">
        <Container className="max-w-none">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-7">
              <div className="flex max-w-none flex-col gap-4">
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

            <Reveal delay={0.08} className="lg:col-span-5">
              <div className="flex items-center justify-center py-4">
                <Logo className="text-2xl sm:text-4xl lg:text-5xl" />
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      <Team />

      <Section
        id="untuk-siapa"
        className="tr-audience"
      >
        <Container className="relative z-10">
          <div className="tr-audience-head">
            <Reveal>
              <div className="flex max-w-2xl flex-col gap-3">
                <p className="flex items-center gap-3 text-base text-muted-foreground">
                  Untuk siapa
                </p>
                <h2 className="text-3xl leading-[1.15] font-medium tracking-tight text-balance sm:text-4xl">
                  Dirancang untuk lintas instansi, dari pemerintah sampai swasta.
                </h2>
                <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Setiap tim bisa mengatur sumber data, filter risiko, dan
                  aturan persetujuannya sendiri.
                </p>
              </div>
            </Reveal>
          </div>
        </Container>

        <Reveal delay={0.08} className="relative z-10 mt-10 sm:mt-14">
          <AudienceCarousel items={audiences} />
        </Reveal>
      </Section>
    </>
  )
}
