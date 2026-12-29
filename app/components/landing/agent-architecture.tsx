import { useState } from "react"
import { Minus, Plus, ShieldCheck } from "lucide-react"

import { Container, Section } from "~/components/landing/container"
import { Reveal } from "~/components/landing/motion"

const SEGMENT_VALUE = 250_000
const SEGMENTS_PER_COLUMN = 30
const TRANSFERS = [
  6, 8, 5, 12, 9, 8, 14, 17, 11, 6, 7, 12, 9, 14, 8, 7, 10, 16, 12, 13, 8, 5, 9,
  14, 30,
]
const PREVIOUS_TRANSFERS = TRANSFERS.slice(0, -1)
const CURRENT_TRANSFER = TRANSFERS[TRANSFERS.length - 1] * SEGMENT_VALUE
const PREVIOUS_TOTAL = PREVIOUS_TRANSFERS.reduce(
  (sum, units) => sum + units,
  0
)
const PREVIOUS_AVERAGE = Math.round(
  (PREVIOUS_TOTAL * SEGMENT_VALUE) / PREVIOUS_TRANSFERS.length
)
const RATIO = Math.round(CURRENT_TRANSFER / PREVIOUS_AVERAGE)

const rupiah = new Intl.NumberFormat("id-ID")
function formatRupiah(value: number) {
  return `Rp${rupiah.format(value)}`
}

const components = [
  {
    id: "gemini",
    title: "Gemini",
    description:
      "Membandingkan nilai transfer dengan riwayat akun dan menjelaskan kenapa transaksi ini perlu ditinjau.",
  },
  {
    id: "adk",
    title: "Google ADK",
    description:
      "Mengatur peran tiap agent, urutan kerja, dan kapan tugas berpindah ke agent lain.",
  },
  {
    id: "tools",
    title: "Tools",
    description:
      "Agent memeriksa riwayat transaksi dan mengenali perangkat lewat BigQuery dan layanan di Cloud Run.",
  },
  {
    id: "guardrails",
    title: "Guardrails",
    description:
      "Menyamarkan data pribadi dan menahan aksi berisiko sampai analis menyetujuinya.",
  },
  {
    id: "approval",
    title: "Human approval",
    description:
      "Analis meninjau bukti, lalu menyetujui, mengubah, atau menolak rekomendasi.",
  },
] as const

type ComponentId = (typeof components)[number]["id"]
type Decision = "pending" | "held" | "allowed"

const maskedRows = [
  ["Nama", "A••• P••••"],
  ["Rekening", "•••• •••• 0712"],
  ["Telepon", "+62 •••• ••39"],
]

function PanelHeader() {
  return (
    <div className="tr-arch-panel-head">
      <span className="tr-arch-panel-label">
        <span className="tr-arch-square" aria-hidden="true" />
        Simulasi transfer
      </span>
      <span className="tr-arch-panel-id">TRX-2048</span>
    </div>
  )
}

function TransferChart() {
  const [hovered, setHovered] = useState<{
    value: number
    key: number
  } | null>(null)

  return (
    <div className="tr-arch-chart-wrap">
      <div
        className="tr-arch-chart"
        aria-hidden="true"
        onPointerLeave={() => setHovered(null)}
        onPointerCancel={() => setHovered(null)}
      >
        {TRANSFERS.map((units, column) => {
          const isCurrent = column === TRANSFERS.length - 1
          const filled = Math.min(units, SEGMENTS_PER_COLUMN)
          return (
            <div
              key={column}
              className="tr-arch-col"
              onPointerEnter={() =>
                setHovered({ value: units * SEGMENT_VALUE, key: column })
              }
              onPointerDown={() =>
                setHovered({ value: units * SEGMENT_VALUE, key: column })
              }
            >
              {Array.from({ length: SEGMENTS_PER_COLUMN }, (_, segment) => (
                <span
                  key={segment}
                  className={`tr-arch-seg${
                    segment < filled
                      ? isCurrent
                        ? " is-current"
                        : " is-filled"
                      : ""
                  }`}
                />
              ))}
            </div>
          )
        })}
      </div>
      <div className="tr-arch-chart-labels">
        <span className={hovered ? "is-hover" : undefined}>
          {hovered
            ? formatRupiah(hovered.value)
            : `${PREVIOUS_TRANSFERS.length} transfer sebelumnya`}
        </span>
        <span className="is-current">Saat ini</span>
      </div>
    </div>
  )
}

function GeminiView() {
  return (
    <div className="tr-arch-view tr-arch-view-gemini">
      <p className="tr-arch-value">{formatRupiah(CURRENT_TRANSFER)}</p>
      <p className="tr-arch-caption">
        <span className="tr-arch-accent">{RATIO}×</span> rata-rata transfer
        sebelumnya
      </p>
      <TransferChart />
      <p className="sr-only">
        Grafik batang {TRANSFERS.length} transfer. {PREVIOUS_TRANSFERS.length}{" "}
        transfer sebelumnya berjumlah{" "}
        {formatRupiah(PREVIOUS_TOTAL * SEGMENT_VALUE)} dengan rata-rata{" "}
        {formatRupiah(PREVIOUS_AVERAGE)}. Transfer saat ini{" "}
        {formatRupiah(CURRENT_TRANSFER)}, {RATIO} kali rata-rata.
      </p>
    </div>
  )
}

function AdkView() {
  return (
    <div className="tr-arch-view tr-arch-view-adk">
      <h4 className="tr-arch-panel-title">Dua pemeriksaan</h4>
      <p className="tr-arch-panel-copy">
        Google ADK membagi tugas ke dua agent.
      </p>
      <svg
        className="tr-arch-diagram"
        viewBox="0 0 240 112"
        fill="none"
        aria-hidden="true"
      >
        <g stroke="#3a3f43" strokeWidth="1" vectorEffect="non-scaling-stroke">
          <path d="M60 56H75V22H90" />
          <path d="M60 56H75V90H90" />
          <path d="M150 22H165V56H180" />
          <path d="M150 90H165V56H180" />
        </g>
        <g fill="#141719" stroke="#2a2e31" strokeWidth="1">
          <rect x="0" y="44" width="60" height="24" />
          <rect x="90" y="10" width="60" height="24" />
          <rect x="90" y="78" width="60" height="24" />
          <rect x="180" y="44" width="60" height="24" />
        </g>
        <g
          fill="#e6e7e4"
          fontSize="10.5"
          textAnchor="middle"
          className="tr-arch-diagram-text"
        >
          <text x="30" y="59.5">Transfer</text>
          <text x="120" y="25.5">Riwayat</text>
          <text x="120" y="93.5">Perangkat</text>
          <text x="210" y="59.5">Laporan</text>
        </g>
      </svg>
    </div>
  )
}

function ToolsView() {
  return (
    <div className="tr-arch-view tr-arch-view-tools">
      <h4 className="tr-arch-panel-title">Perangkat baru</h4>
      <p className="tr-arch-panel-copy">
        Belum pernah dipakai di akun ini.
      </p>
      <dl className="tr-arch-rows">
        <div className="tr-arch-row">
          <dt>Riwayat</dt>
          <dd>{PREVIOUS_TRANSFERS.length} transfer</dd>
        </div>
        <div className="tr-arch-row">
          <dt>Rata-rata</dt>
          <dd>{formatRupiah(PREVIOUS_AVERAGE)}</dd>
        </div>
        <div className="tr-arch-row">
          <dt>ID perangkat</dt>
          <dd>Belum dikenal</dd>
        </div>
      </dl>
    </div>
  )
}

function GuardrailsView() {
  return (
    <div className="tr-arch-view tr-arch-view-guardrails">
      <h4 className="tr-arch-panel-title">Identitas terlindungi</h4>
      <p className="tr-arch-panel-copy">
        Agent hanya melihat sebagian data.
      </p>
      <dl className="tr-arch-rows">
        {maskedRows.map(([label, value]) => (
          <div key={label} className="tr-arch-row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function ApprovalView({
  decision,
  onDecide,
  onReset,
}: {
  decision: Decision
  onDecide: (decision: Decision) => void
  onReset: () => void
}) {
  const status =
    decision === "held"
      ? "Transfer ditahan"
      : decision === "allowed"
        ? "Transfer diizinkan"
        : "Menunggu keputusan analis"
  return (
    <div className="tr-arch-view tr-arch-view-approval">
      <p className="tr-arch-value">{formatRupiah(CURRENT_TRANSFER)}</p>
      <p className="tr-arch-status" role="status" data-decision={decision}>
        {status}
      </p>
      <p className="tr-arch-panel-copy">
        Nominalnya {RATIO}× rata-rata dan perangkatnya baru.
      </p>
      <div className="tr-arch-approval-actions">
        <button
          type="button"
          className="tr-arch-btn"
          aria-pressed={decision === "held"}
          onClick={() => onDecide("held")}
        >
          Tahan
        </button>
        <button
          type="button"
          className="tr-arch-btn tr-arch-btn-primary"
          aria-pressed={decision === "allowed"}
          onClick={() => onDecide("allowed")}
        >
          Izinkan
        </button>
      </div>
      <button
        type="button"
        className="tr-arch-reset"
        data-decision={decision}
        onClick={onReset}
      >
        Ulangi simulasi
      </button>
    </div>
  )
}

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
      "Siapa memutuskan apa, kapan, dan berdasarkan bukti mana: semuanya tersimpan.",
  },
]

const impacts = [
  { value: "Rp2,4 M", label: "dana dicegah" },
  { value: "8 menit", label: "waktu investigasi" },
  { value: "1.204", label: "akun UMKM terlindungi" },
  { value: "-32%", label: "false positive" },
]

export function AgentArchitecture() {
  const [openId, setOpenId] = useState<ComponentId | null>("gemini")
  const [previewId, setPreviewId] = useState<ComponentId>("gemini")
  const [decision, setDecision] = useState<Decision>("pending")

  const toggleComponent = (id: ComponentId) => {
    if (openId === id) {
      setOpenId(null)
      return
    }
    setOpenId(id)
    setPreviewId(id)
  }

  return (
    <Section id="arsitektur" className="tr-arch relative isolate overflow-hidden">
      <div className="tr-arch-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 flex flex-col gap-12">
        <div className="tr-arch-inner">
          <Reveal>
            <div className="flex max-w-[600px] flex-col gap-2.5">
              <p className="text-[13px] leading-relaxed text-[#AFB0B0]">
                Arsitektur
              </p>
              <h2 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance text-[#F4F4F1] sm:text-[32px]">
                Dibangun di atas Google AI stack.
              </h2>
              <p className="max-w-[560px] text-pretty text-[15px] leading-relaxed text-[#AFB0B0]">
                Gemini menyusun penalaran, Google ADK mengatur agent, dan
                guardrails memastikan manusia tetap memegang keputusan akhir.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="tr-arch-body">
              <div className="tr-arch-panel">
                <PanelHeader />
                <div className="tr-arch-panel-stack">
                  {components.map((item) => {
                    const isActive = item.id === previewId
                    return (
                      <div
                        key={item.id}
                        className={`tr-arch-panel-view${
                          isActive ? " is-active" : ""
                        }`}
                        aria-hidden={!isActive}
                        inert={!isActive}
                      >
                        {item.id === "gemini" ? <GeminiView /> : null}
                        {item.id === "adk" ? <AdkView /> : null}
                        {item.id === "tools" ? <ToolsView /> : null}
                        {item.id === "guardrails" ? <GuardrailsView /> : null}
                        {item.id === "approval" ? (
                          <ApprovalView
                            decision={decision}
                            onDecide={setDecision}
                            onReset={() => setDecision("pending")}
                          />
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="tr-arch-accordion">
                {components.map((item) => {
                  const isOpen = openId === item.id
                  return (
                    <div key={item.id} className="tr-arch-item">
                      <h3 className="m-0">
                        <button
                          type="button"
                          id={`arch-trigger-${item.id}`}
                          className="tr-arch-trigger"
                          aria-expanded={isOpen}
                          aria-controls={`arch-panel-${item.id}`}
                          onClick={() => toggleComponent(item.id)}
                        >
                          <span>{item.title}</span>
                          {isOpen ? (
                            <Minus
                              className="size-[18px]"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                          ) : (
                            <Plus
                              className="size-[18px]"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </h3>
                      <div
                        id={`arch-panel-${item.id}`}
                        role="region"
                        aria-labelledby={`arch-trigger-${item.id}`}
                        aria-hidden={!isOpen}
                        className="tr-arch-desc"
                        data-open={isOpen}
                      >
                        <div className="tr-arch-desc-inner">
                          <p>{item.description}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </Reveal>
        </div>

        <Container>
          <Reveal delay={0.08}>
            <div className="flex flex-col gap-6 border border-border/60 bg-card p-5 sm:p-6 lg:p-8">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 size-6 shrink-0 text-muted-foreground sm:size-7"
                strokeWidth={1.5}
              />
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-medium tracking-tight sm:text-xl">
                  Kepercayaan & kontrol manusia
                </h3>
                <p className="text-sm text-muted-foreground">
                  Batas yang membuat agent aman dipakai di lingkungan nyata.
                </p>
              </div>
            </div>

            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {controls.map((control) => (
                <div key={control.title} className="flex flex-col gap-1 pt-4">
                  <p className="text-sm font-medium">{control.title}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {control.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              {impacts.map((impact) => (
                <div key={impact.label} className="flex flex-col gap-1">
                  <p className="text-2xl font-semibold tracking-tight tabular-nums">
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
          </div>
          </Reveal>
        </Container>
      </div>
    </Section>
  )
}
