import { useEffect, useState } from "react"
import { ExternalLink, LoaderCircle, MapPin, Sparkles, X } from "lucide-react"
import { Bar, BarChart, XAxis, YAxis } from "recharts"

import { Button } from "~/components/ui/button"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart"
import {
  categoryColor,
  categoryLabel,
  formatWib,
  severityLabel,
  type LiveConnection,
  type LiveSignal,
} from "~/lib/live-types"

const impactChartConfig = {
  score: {
    label: "Skor Risiko",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

function buildImpactData(signal: LiveSignal) {
  const base =
    signal.severity === "critical"
      ? 85
      : signal.severity === "high"
        ? 68
        : signal.severity === "medium"
          ? 48
          : 28

  if (signal.category === "gempa") {
    return [
      { sector: "Logistik", score: Math.min(100, base + 10) },
      { sector: "Energi", score: Math.min(100, base) },
      { sector: "Asuransi", score: Math.min(100, base + 5) },
      { sector: "Pasar", score: Math.max(15, base - 15) },
    ]
  }
  if (signal.category === "siber") {
    return [
      { sector: "Perbankan", score: Math.min(100, base + 10) },
      { sector: "Cloud", score: Math.min(100, base + 5) },
      { sector: "Pasar", score: Math.max(15, base - 10) },
      { sector: "Logistik", score: Math.max(10, base - 25) },
    ]
  }
  return [
    { sector: "Energi", score: Math.min(100, base + 8) },
    { sector: "Valas", score: Math.min(100, base + 4) },
    { sector: "Pasar", score: Math.max(15, base - 5) },
    { sector: "Logistik", score: Math.max(15, base - 10) },
  ]
}

export function SelectionPanels({
  signal,
  connection,
  onCloseSignal,
  onCloseConnection,
}: {
  signal: LiveSignal | null
  connection: LiveConnection | null
  signals?: LiveSignal[]
  onSelectSignal?: (signal: LiveSignal) => void
  onCloseSignal: () => void
  onCloseConnection: () => void
}) {
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    setAiAnalysis(null)
    setAnalyzing(false)
  }, [signal?.id])

  if (!signal && !connection) return null

  const runAiAnalysis = async () => {
    if (!signal || analyzing) return
    setAnalyzing(true)
    setAiAnalysis(null)
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Analisa dampak ekonomi dan pasar dari sinyal ini secara singkat: "${signal.title}" (${signal.source}). Detail: ${signal.detail}`,
        }),
      })
      const data = (await res.json()) as { reply?: string; error?: string }
      setAiAnalysis(
        res.ok
          ? (data.reply ?? "Tidak ada respons dari AI.")
          : (data.error ?? "Gagal menghubungi AI.")
      )
    } catch {
      setAiAnalysis("Koneksi ke /api/agent gagal.")
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-background p-4">
      <div className="flex items-center justify-between border-b border-border pb-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          {signal ? "Selection Inspector" : "Relasi Spasial"}
        </span>
        <button
          type="button"
          onClick={signal ? onCloseSignal : onCloseConnection}
          aria-label="Tutup panel detail"
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {signal ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: categoryColor[signal.category] }}
              />
              {categoryLabel[signal.category]} · {severityLabel[signal.severity]}
            </span>
            <h3 className="text-sm leading-snug font-semibold text-foreground">
              {signal.title}
            </h3>
            <p className="text-xs font-medium text-foreground/80">
              {signal.metric}
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <span className="text-xs font-medium text-muted-foreground">
              Properties
            </span>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
              <dt className="text-muted-foreground">Sumber</dt>
              <dd className="text-right font-medium text-foreground">
                {signal.source}
              </dd>
              <dt className="text-muted-foreground">Waktu</dt>
              <dd className="text-right tabular-nums text-foreground">
                {formatWib(signal.occurredAt)}
              </dd>
              <dt className="text-muted-foreground">Koordinat</dt>
              <dd className="flex items-center justify-end gap-1 tabular-nums text-foreground">
                <MapPin className="size-3 text-muted-foreground" />
                {signal.latitude != null && signal.longitude != null
                  ? `${signal.latitude.toFixed(4)}, ${signal.longitude.toFixed(4)}`
                  : "—"}
              </dd>
              <dt className="text-muted-foreground">Tingkat</dt>
              <dd className="text-right font-medium text-foreground">
                {severityLabel[signal.severity]}
              </dd>
            </dl>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-border pt-3">
            <span className="text-xs font-medium text-muted-foreground">
              Estimasi Risiko Sektor
            </span>
            <ChartContainer config={impactChartConfig} className="h-32 w-full">
              <BarChart data={buildImpactData(signal)} layout="vertical">
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  dataKey="sector"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  className="text-[11px]"
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Bar
                  dataKey="score"
                  fill={categoryColor[signal.category] ?? "#38bdf8"}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={runAiAnalysis}
              disabled={analyzing}
              className="w-full"
            >
              {analyzing ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              {analyzing ? "Menganalisis…" : "Analisa dengan AI"}
            </Button>
            {aiAnalysis ? (
              <div className="rounded-md bg-muted/60 p-2.5 text-xs leading-relaxed break-words whitespace-pre-line text-foreground">
                {aiAnalysis}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5 border-t border-border pt-3">
            <span className="text-xs font-medium text-muted-foreground">
              Detail
            </span>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {signal.detail}
            </p>
          </div>

          {signal.url ? (
            <div className="border-t border-border pt-3">
              <a
                href={signal.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Buka sumber resmi
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          ) : null}
        </div>
      ) : connection ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: connection.color }}
            />
            Koneksi aktif
          </div>
          <p className="text-sm font-semibold text-foreground">
            {connection.label}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Dihitung secara presisi dari koordinat sinyal live, bukan asumsi rute.
          </p>
        </div>
      ) : null}
    </aside>
  )
}
