import { BrainCircuit, Database, ShieldCheck, UserCheck } from "lucide-react"
import { cn } from "cn"

import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const steps = [
  {
    title: "Deteksi",
    agent: "Orbit Core",
    description:
      "Agent data memantau sinyal transaksi, akun, perangkat, dan lokasi. Anomali pertama langsung ditandai.",
    icon: Database,
  },
  {
    title: "Investigasi",
    agent: "Trace AI",
    description:
      "Agent investigasi menghubungkan entitas, menyusun hipotesis, dan menunjukkan bukti serta tingkat keyakinan.",
    icon: BrainCircuit,
  },
  {
    title: "Keputusan",
    agent: "Manusia",
    description:
      "Analis menyetujui, meminta bukti tambahan, atau menolak rekomendasi agent. Tidak ada aksi berisiko tanpa persetujuan.",
    icon: UserCheck,
  },
  {
    title: "Aksi & audit",
    agent: "Sentinel · Atlas",
    description:
      "Agent respons menjalankan tindakan yang disetujui, sementara Atlas mencatat setiap langkah di jejak audit.",
    icon: ShieldCheck,
  },
]

const impacts = [
  { value: "Rp2,4 M", label: "dana dicegah" },
  { value: "8 menit", label: "waktu investigasi" },
  { value: "1.204", label: "akun UMKM terlindungi" },
  { value: "100%", label: "keputusan manusia" },
]

export function AgentFlow() {
  return (
    <Section id="cara-kerja" className="border-t border-border/60">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Cara kerja"
            title="Agent bekerja. Manusia memutuskan."
            description="Satu alur yang jelas dari sinyal pertama sampai tindakan yang tercatat, dengan manusia di kursi komando."
          />
        </Reveal>

        <Stagger className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isDecision = step.agent === "Manusia"

            return (
              <StaggerItem key={step.title} className="h-full">
                <Card
                  className={cn(
                    "tr-flow-step relative flex h-full flex-col gap-5 bg-card p-5 sm:p-6",
                    isDecision && "border-brand/60 bg-[#1b1b1a]"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <Icon
                      className={cn(
                        "size-6 shrink-0 sm:size-7",
                        isDecision ? "text-brand" : "text-muted-foreground"
                      )}
                      strokeWidth={1.5}
                    />
                    <span className="text-sm text-muted-foreground tabular-nums">
                      0{index + 1}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-lg font-medium tracking-tight">
                      {step.title}
                    </h3>
                    <p
                      className={cn(
                        "text-sm",
                        isDecision
                          ? "font-medium text-brand"
                          : "text-muted-foreground"
                      )}
                    >
                      {step.agent}
                    </p>
                  </div>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>

        <Reveal delay={0.08}>
          <Card className="grid gap-6 bg-card p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            {impacts.map((impact) => (
              <div key={impact.label} className="flex flex-col gap-1">
                <p className="text-2xl font-semibold tracking-tight tabular-nums">
                  {impact.value}
                </p>
                <p className="text-sm text-muted-foreground">{impact.label}</p>
              </div>
            ))}
            <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">
              Ilustrasi simulasi untuk demo. Angka aktual mengikuti data dan
              kebijakan setiap organisasi.
            </p>
          </Card>
        </Reveal>
      </Container>
    </Section>
  )
}
