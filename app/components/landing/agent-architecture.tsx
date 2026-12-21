import {
  Bot,
  BrainCircuit,
  Database,
  FileCheck2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react"

import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const layers = [
  {
    title: "Gemini",
    role: "Model penalaran",
    description:
      "Membaca sinyal, menyusun hipotesis, dan menjelaskan alasan di balik setiap rekomendasi.",
    icon: BrainCircuit,
  },
  {
    title: "Google ADK",
    role: "Kerangka agent",
    description:
      "Mengatur peran tiap agent, urutan langkah, dan perpindahan tugas antar-agent.",
    icon: Bot,
  },
  {
    title: "Tools",
    role: "BigQuery · Cloud Run",
    description:
      "Agent hanya boleh memanggil tool yang terdaftar: kueri data, cek rekening, lacak perangkat.",
    icon: Database,
  },
  {
    title: "Guardrails",
    role: "Batas wewenang",
    description:
      "Tool allowlist, penyamaran data pribadi, dan larangan aksi berisiko tanpa persetujuan.",
    icon: Lock,
  },
  {
    title: "Human approval",
    role: "Keputusan akhir",
    description:
      "Analis menyetujui, mengubah, atau menolak rekomendasi sebelum tindakan dijalankan.",
    icon: UserCheck,
  },
  {
    title: "Audit",
    role: "Jejak permanen",
    description:
      "Setiap langkah agent dan keputusan manusia tercatat dan bisa ditinjau ulang.",
    icon: FileCheck2,
  },
]

const controls = [
  {
    title: "Agent tidak bertindak sendiri",
    description:
      "Blokir, eskalasi, dan perubahan data hanya berjalan setelah analis menyetujui.",
  },
  {
    title: "Wewenang dibatasi",
    description:
      "Setiap agent punya daftar tool dan data yang boleh diakses, tidak lebih.",
  },
  {
    title: "Data pribadi disamarkan",
    description:
      "Nama, nomor identitas, dan rekening ditampilkan sebagian sampai analis berhak melihat.",
  },
  {
    title: "Semua keputusan tercatat",
    description:
      "Siapa memutuskan apa, kapan, dan berdasarkan bukti mana — semuanya tersimpan.",
  },
]

const impacts = [
  { value: "Rp2,4 M", label: "dana dicegah" },
  { value: "8 menit", label: "waktu investigasi" },
  { value: "1.204", label: "akun UMKM terlindungi" },
  { value: "-32%", label: "false positive" },
]

export function AgentArchitecture() {
  return (
    <Section id="arsitektur">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Arsitektur"
            title="Dibangun di atas Google AI stack."
            description="Gemini menyusun penalaran, Google ADK mengatur agent, dan guardrails memastikan manusia tetap memegang keputusan akhir."
          />
        </Reveal>

        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {layers.map((layer, index) => {
            const Icon = layer.icon

            return (
              <StaggerItem key={layer.title}>
                <Card className="flex h-full flex-col gap-4 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <Icon
                      className="size-6 shrink-0 text-muted-foreground sm:size-7"
                      strokeWidth={1.5}
                    />
                    <span className="text-xs tabular-nums text-muted-foreground">
                      0{index + 1}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-lg font-medium tracking-tight">
                      {layer.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {layer.role}
                    </p>
                  </div>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {layer.description}
                  </p>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>

        <Reveal delay={0.08}>
          <Card className="flex flex-col gap-6 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <ShieldCheck
                className="size-6 shrink-0 text-muted-foreground sm:size-7"
                strokeWidth={1.5}
              />
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-medium tracking-tight">
                  Kepercayaan & kontrol manusia
                </h3>
                <p className="text-sm text-muted-foreground">
                  Batas yang membuat agent aman dipakai di lingkungan nyata.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {controls.map((control) => (
                <div key={control.title} className="flex flex-col gap-1">
                  <p className="text-sm font-medium">{control.title}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {control.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 border-t border-border/60 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              {impacts.map((impact) => (
                <div key={impact.label} className="flex flex-col gap-1">
                  <p className="text-2xl font-medium tracking-tight tabular-nums">
                    {impact.value}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {impact.label}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              Ilustrasi simulasi untuk demo. Angka aktual mengikuti data dan
              kebijakan setiap organisasi.
            </p>
          </Card>
        </Reveal>
      </Container>
    </Section>
  )
}
