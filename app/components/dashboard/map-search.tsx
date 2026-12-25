import { Search, X } from "lucide-react"

import { useGeoLayerStore } from "~/components/geospatial"
import { categoryLabel, type LiveSignal } from "~/lib/live-types"

export function MapSearch({
  query,
  results,
  onQueryChange,
  onSelect,
}: {
  query: string
  results: LiveSignal[]
  onQueryChange: (value: string) => void
  onSelect: (signal: LiveSignal) => void
}) {
  const panelOpen = useGeoLayerStore((state) => state.mapPanelOpen)
  const trimmed = query.trim()

  return (
    <div className="absolute top-2 right-12 z-20 w-48 sm:w-60 max-md:top-16 max-md:right-12 max-md:left-3 max-md:w-auto">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onQueryChange("")
          }}
          type="search"
          placeholder="Cari sinyal, sumber, wilayah…"
          aria-label="Cari sinyal live"
          className="h-8 w-full rounded-md border border-border bg-background pr-7 pl-7 text-xs shadow-sm outline-none focus:ring-2 focus:ring-ring/50"
        />
        {trimmed ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Hapus pencarian sinyal"
            title="Hapus pencarian"
            className="absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        ) : null}
      </div>
      {trimmed ? (
        results.length > 0 ? (
          <div className="mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-md border border-border bg-background shadow-md">
            {results.map((signal) => (
              <button
                key={signal.id}
                type="button"
                onClick={() => onSelect(signal)}
                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent"
              >
                <span className="min-w-0">
                  <span className="block truncate">{signal.title}</span>
                  <span className="block truncate text-[9px] text-muted-foreground">
                    {signal.source}
                    {signal.longitude !== null && signal.latitude !== null
                      ? ` · ${signal.latitude.toFixed(2)}, ${signal.longitude.toFixed(2)}`
                      : ""}
                  </span>
                </span>
                <span className="shrink-0 rounded-md bg-muted/60 px-1.5 py-0.5 text-[9px] text-muted-foreground">
                  {categoryLabel[signal.category]}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-1 rounded-md border border-border bg-background px-2.5 py-2 text-[10px] text-muted-foreground shadow-md">
            Tidak ada sinyal yang cocok dengan “{trimmed}”.
          </div>
        )
      ) : null}
    </div>
  )
}
