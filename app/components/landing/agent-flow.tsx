import { BrainCircuit, Radar, ShieldCheck, UserCheck } from "lucide-react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"

const steps = [
  {
    title: "Deteksi",
    agent: "Orbit Core",
    description:
      "Mengumpulkan sinyal cuaca dan AQI, gempa BMKG, posisi pesawat ADS-B, kerentanan CISA KEV, kurs ECB, dan berita live ke dalam satu peta situasi.",
    icon: Radar,
  },
  {
    title: "Investigasi",
    agent: "Trace AI",
    description:
      "Membaca bukti terbaru lengkap dengan waktu WIB, menghubungkan dampak ekonomi dalam connection map, dan menggambar overlay taknpm tis di peta.",
    icon: BrainCircuit,
  },
  {
    title: "Keputusan",
    agent: "Analis manusia",
    description:
      "Manusia meninjau bukti, memeriksa celah data yang ditandai AI, lalu menyetujui atau menolak hingga tiga rekomendasi langkah tindak lanjut.",
    icon: UserCheck,
  },
  {
    title: "Aksi & audit",
    agent: "Sentinel & Atlas",
    description:
      "Setiap keputusan, feedback, dan riwayat analisis disimpan permanen di Supabase dan dapat diekspor sebagai CSV atau JSON kapan saja.",
    icon: ShieldCheck,
  },
]

export function AgentFlow() {
  return (
    <Section id="cara-kerja">
      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow="Cara kerja"
          title="Agent bekerja. Manusia memutuskan."
          description="Satu alur yang jelas dari sinyal pertama sampai keputusan yang tercatat."
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <article
                key={step.title}
                className="flex min-h-[19rem] flex-col justify-between bg-card p-6 sm:min-h-[21rem] sm:p-7"
                style={{
                  clipPath: "polygon(0 0, 86% 0, 100% 14%, 100% 100%, 0 100%)",
                }}
              >
                <div className="flex flex-col gap-3">
                  <Icon
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-medium text-foreground">
                      {step.title}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {step.agent}
                    </span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </article>
            )
          })}
        </div>
      </Container>
    </Section>
  )
}
