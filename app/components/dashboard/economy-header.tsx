import { memo } from "react"
import { LineChart, RefreshCw } from "lucide-react"

import { formatWib } from "~/lib/live-types"

export const EconomyHeader = memo(function EconomyHeader({
  generatedAt,
  sourcesOnline,
  sourcesTotal,
  refreshing,
  autoRefresh,
  onRefresh,
  onToggleAuto,
}: {
  generatedAt: string
  sourcesOnline: number
  sourcesTotal: number
  refreshing: boolean
  autoRefresh: boolean
  onRefresh: () => void
  onToggleAuto: () => void
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-center gap-2 text-muted-foreground">
          <LineChart className="size-4 shrink-0" />
          <span className="text-sm font-medium">Ekonomi live</span>
        </div>
        <h1 className="text-xl font-medium tracking-tight sm:text-2xl">
          Pasar, makro, dan sentimen dalam satu snapshot.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Kuotasi pasar dari TradingView Scanner, kurs referensi ECB, indikator
          tahunan World Bank untuk Indonesia dan pembanding ASEAN, kripto
          CoinGecko, serta sentimen Alternative.me. Semua angka berasal dari
          sumber publik, tanpa data contoh.
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1 text-xs ring-1 ring-white/10">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
          </span>
          <span className="tabular-nums">
            Live · {sourcesOnline}/{sourcesTotal} sumber
          </span>
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatWib(generatedAt, { second: "2-digit" })}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Memuat" : "Segarkan"}
          </button>
          <span className="text-muted-foreground/40" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={onToggleAuto}
            aria-pressed={autoRefresh}
            className={`text-xs transition-colors hover:text-foreground ${
              autoRefresh ? "text-emerald-400" : "text-muted-foreground"
            }`}
          >
            Auto 60 dtk {autoRefresh ? "aktif" : "mati"}
          </button>
        </div>
      </div>
    </header>
  )
})
