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
      "Mengumpulkan data cuaca, kebencanaan, berita, pasar, dan koordinat ke dalam satu peta live.",
    icon: Orbit,
  },
  {
    name: "Trace AI",
    role: "Agent investigasi",
    description:
      "Menganalisis sinyal live, menyusun peta koneksi, dan menggambar overlay risiko di atas peta.",
    icon: BrainCircuit,
  },
  {
    name: "Sentinel",
    role: "Agent respons",
    description:
      "Menyusun rekomendasi langkah lanjutan yang baru berjalan setelah disetujui analis.",
    icon: ShieldCheck,
  },
  {
    name: "Atlas",
    role: "Orkestrasi agent",
    description:
      "Mengatur alur antar-agent, hak akses pengguna, dan pencatatan jejak audit.",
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
                className="flex min-h-[14rem] flex-col justify-between bg-card p-6 sm:p-7"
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
