import { Check, Download, LoaderCircle, RefreshCw } from "lucide-react"

import {
  categoryFilterOrder,
  severityDot,
  type CategoryFilter,
} from "~/components/dashboard/dashboard-types"
import {
  categoryLabel,
  formatWib,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"

type ReviewState = "idle" | "saving" | "saved" | "error"

export function AgentFilters({
  counts,
  filter,
  onFilter,
}: {
  counts: Record<CategoryFilter, number>
  filter: CategoryFilter
  onFilter: (filter: CategoryFilter) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5 px-4">
      {categoryFilterOrder.map((item) => {
        const active = item === filter
        return (
          <button
            key={item}
            type="button"
            onClick={() => onFilter(item)}
            aria-pressed={active}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {item === "semua" ? "Semua" : categoryLabel[item]}
            <span className="ml-1 tabular-nums opacity-60">{counts[item]}</span>
          </button>
        )
      })}
    </div>
  )
}

export function SignalFeed({
  snapshot,
  feed,
  review,
  onFocus,
  onRefresh,
  onReview,
  refreshing,
}: {
  snapshot: LiveSnapshot
  feed: LiveSignal[]
  review: ReviewState
  onFocus: (signal: LiveSignal) => void
  onRefresh: () => void
  onReview: () => void
  refreshing: boolean
}) {
  const downloadSnapshot = () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `traceorbit-live-${snapshot.generatedAt.slice(0, 19).replace(/[:T]/g, "-")}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-4 mt-3 flex min-h-0 flex-[0_0_38%] flex-col overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
        <span className="text-xs font-medium text-muted-foreground">
          Sinyal live
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRefresh}
            title="Segarkan dari sumber"
            aria-label="Segarkan dari sumber"
            className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
          >
            <RefreshCw
              className={`size-3 ${refreshing ? "animate-spin" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={downloadSnapshot}
            title="Unduh snapshot JSON"
            aria-label="Unduh snapshot JSON"
            className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
          >
            <Download className="size-3" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {feed.length === 0 ? (
          <p className="px-3 py-6 text-center text-[11px] text-muted-foreground">
            Tidak ada sinyal untuk filter ini.
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5 p-1.5">
            {feed.map((signal) => (
              <li key={signal.id}>
                <button
                  type="button"
                  onClick={() => onFocus(signal)}
                  className="flex w-full flex-col gap-0.5 rounded-md px-2.5 py-1.5 text-left transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${severityDot[signal.severity]}`}
                    />
                    <span className="truncate text-[11px] font-medium">
                      {signal.title}
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-2 pl-3 text-[10px] text-muted-foreground">
                    <span className="truncate">{signal.metric}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatWib(signal.occurredAt, {
                        day: undefined,
                        month: undefined,
                      })}
                    </span>
                  </span>
                  <span className="truncate pl-3 text-[9px] text-muted-foreground/70">
                    {signal.source}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/5 px-3 py-1.5">
        <span className="text-[10px] text-muted-foreground">
          {snapshot.summary.signals} sinyal ·{" "}
          {snapshot.summary.medianLatencyMs ?? "-"} ms median
        </span>
        <button
          type="button"
          onClick={onReview}
          disabled={review === "saving"}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-foreground/80 underline underline-offset-2 hover:text-foreground disabled:opacity-50"
        >
          {review === "saved" ? (
            <>
              <Check className="size-3" />
              Tercatat di audit
            </>
          ) : review === "saving" ? (
            <>
              <LoaderCircle className="size-3 animate-spin" />
              Mencatat…
            </>
          ) : review === "error" ? (
            "Gagal mencatat"
          ) : (
            "Catat tinjauan"
          )}
        </button>
      </div>
    </div>
  )
}
