import { BrainCircuit, Globe2, Orbit, ShieldCheck } from "lucide-react"

import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const platforms = [
  {
    name: "Orbit Core",
    subtitle: "Agent data",
    description:
      "Mengumpulkan catatan jaringan, transaksi, lokasi, dan daftar ancaman, lalu menghubungkannya dalam satu tampilan yang siap dianalisis.",
    icon: Orbit,
  },
  {
    name: "Trace AI",
    subtitle: "Agent investigasi",
    description:
      "Menemukan pola tersembunyi, menghubungkan pelaku, menyusun hipotesis, dan menunjukkan tingkat keyakinan sebelum diambil keputusan.",
    icon: BrainCircuit,
  },
  {
    name: "Sentinel",
    subtitle: "Agent respons",
    description:
      "Menyiapkan tindakan seperti blokir atau eskalasi. Aksi berisiko hanya berjalan setelah analis menyetujuinya.",
    icon: ShieldCheck,
  },
  {
    name: "Atlas",
    subtitle: "Orkestrasi agent",
    description:
      "Menjalankan Phantom-9 sepenuhnya di cloud, mengatur koordinasi antar-agent, hak akses, dan jejak audit.",
    icon: Globe2,
  },
]

export function Platforms() {
  return (
    <Section id="platform">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Platform"
            title="Phantom-9: empat agent, satu sistem."
            description="Dibangun untuk tim ekonomi digital yang butuh kecepatan agent, dengan keputusan akhir tetap di tangan manusia."
          />
        </Reveal>

        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {platforms.map((platform) => {
            const Icon = platform.icon
            return (
              <StaggerItem key={platform.name}>
                <Card className="flex h-full flex-col gap-3 p-5">
                  <div className="flex items-start gap-2.5">
                    <Icon
                      className="mt-0.5 size-6 shrink-0 text-muted-foreground sm:size-7"
                      strokeWidth={1.5}
                    />
                    <div className="flex flex-col gap-0.5">
                      <h3 className="text-lg font-medium tracking-tight">
                        {platform.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {platform.subtitle}
                      </p>
                    </div>
                  </div>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {platform.description}
                  </p>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>
      </Container>
    </Section>
  )
}
