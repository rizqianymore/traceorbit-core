import { Banknote, LifeBuoy, Shield, Zap } from "lucide-react"

import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const sectors = [
  {
    name: "Pertahanan & keamanan siber",
    description:
      "Melacak serangan terkoordinasi, memahami pola penyusupan, dan melindungi infrastruktur penting.",
    icon: Shield,
    image: "/sectors/defense.webp",
    imageAlt: "Panel jaringan dan kabel fiber optik",
  },
  {
    name: "Keuangan & perbankan",
    description:
      "Mendeteksi aliran dana mencurigakan, transaksi lintas negara yang tidak wajar, dan penipuan terorganisir.",
    icon: Banknote,
    image: "/sectors/finance.webp",
    imageAlt: "Grafik pergerakan pasar keuangan di layar",
  },
  {
    name: "Infrastruktur penting & energi",
    description:
      "Memantau ancaman fisik dan digital pada listrik, pelabuhan, dan rantai pasok nasional.",
    icon: Zap,
    image: "/sectors/energy.webp",
    imageAlt: "Menara transmisi listrik dan jaringan kabel",
  },
  {
    name: "Krisis & bencana",
    description:
      "Memetakan situasi lapangan, melacak logistik darurat, dan menyatukan koordinasi antar lembaga.",
    icon: LifeBuoy,
    image: "/sectors/crisis.webp",
    imageAlt: "Tim tanggap darurat di kawasan terdampak banjir",
  },
]

export function Sectors() {
  return (
    <Section id="sektor">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Bidang"
            title="Untuk bidang yang risikonya tinggi."
            description="Setiap bidang punya jenis ancaman dan aturan yang berbeda. Phantom-9 menyesuaikan diri tanpa memperlambat analisis."
          />
        </Reveal>

        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sectors.map((sector) => {
            const Icon = sector.icon
            return (
              <StaggerItem key={sector.name}>
                <Card className="flex h-full flex-col gap-4 p-4">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className="size-5 shrink-0 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                      <h3 className="text-lg font-medium tracking-tight">
                        {sector.name}
                      </h3>
                    </div>
                    <p className="text-base leading-relaxed text-muted-foreground">
                      {sector.description}
                    </p>
                  </div>

                  <div className="relative mt-auto aspect-[16/10] w-full overflow-hidden rounded-[1rem] border border-border/60 bg-muted">
                    <img
                      src={sector.image}
                      alt={sector.imageAlt}
                      className="absolute inset-0 h-full w-full object-cover saturate-[0.85]"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-background/25" />
                  </div>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>
      </Container>
    </Section>
  )
}
