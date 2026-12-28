import { BrainCircuit, Layers, Orbit, ShieldCheck } from "lucide-react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"

const agents = [
  {
    name: "Orbit Core",
    role: "Agent data",
    description:
      "Mengumpulkan data cuaca dan AQI di 21 kota dari Open-Meteo, gempa BMKG, posisi pesawat ADS-B, kerentanan CISA KEV, kurs ECB, dan RSS berita nasional serta global ke dalam satu snapshot live terstruktur.",
    icon: Orbit,
  },
  {
    name: "Trace AI",
    role: "Agent investigasi",
    description:
      "Membaca snapshot live beserta kuotasi pasar dan berita terbaru untuk menjawab pertanyaan analis, memetakan rantai dampak dalam connection map interaktif, serta menggambar overlay taktis langsung di atas peta.",
    icon: BrainCircuit,
  },
  {
    name: "Sentinel",
    role: "Agent respons",
    description:
      "Menyusun hingga tiga rekomendasi langkah tindak lanjut berbasis bukti sinyal terbaru lengkap dengan sumber dan waktu WIB. Seluruh keputusan akhir tetap menunggu persetujuan atau penolakan manusia.",
    icon: ShieldCheck,
  },
  {
    name: "Atlas",
    role: "Orkestrasi agent",
    description:
      "Mengelola autentikasi pengguna melalui Supabase Auth, mengatur akses data dan batas rate limit API, serta menyimpan seluruh riwayat analisis, feedback, dan jejak keputusan manusia ke log audit permanen.",
    icon: Layers,
  },
]

export function Platforms() {
  return (
    <Section id="platform">
      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow="Phantom-9"
          title="Arsitektur agent."
          description="Empat peran terpisah agar pengumpulan data, analisis, respons, dan audit tetap jelas."
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {agents.map((agent) => {
            const Icon = agent.icon
            return (
              <article
                key={agent.name}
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
                      {agent.name}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {agent.role}
                    </span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {agent.description}
                </p>
              </article>
            )
          })}
        </div>
      </Container>
    </Section>
  )
}
