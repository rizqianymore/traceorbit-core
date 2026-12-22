import { LineChart, RefreshCw } from "lucide-react"

import { formatWib } from "~/lib/live-types"

export function EconomyHeader({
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
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-muted-foreground">
          <LineChart className="size-4" />
          <span className="text-sm font-medium">Ekonomi live</span>
        </div>
        <h1 className="text-2xl font-medium tracking-tight">
          Pasar, makro, dan sentimen dalam satu snapshot.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Kuotasi pasar dari TradingView Scanner, kurs referensi ECB, indikator
          tahunan World Bank untuk Indonesia dan pembanding ASEAN, kripto
          CoinGecko, serta sentimen Alternative.me. Semua angka berasal dari
          sumber publik, tanpa data contoh.
        </p>
      </div>

      <div className="flex flex-col items-end gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[10px]">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
          </span>
          LIVE · {sourcesOnline}/{sourcesTotal} sumber
        </span>
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {formatWib(generatedAt, { second: "2-digit" })}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <RefreshCw
              className={`size-3 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Memuat" : "Segarkan"}
          </button>
          <span className="text-muted-foreground/40">·</span>
          <button
            type="button"
            onClick={onToggleAuto}
            aria-pressed={autoRefresh}
            className="text-[10px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Auto 60 dtk {autoRefresh ? "aktif" : "mati"}
          </button>
        </div>
      </div>
    </header>
  )
}
