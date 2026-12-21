import { Search } from "lucide-react"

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
  return (
    <div className="absolute top-2 right-12 z-20 w-44 sm:w-56">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Cari sinyal, sumber, wilayah…"
          aria-label="Cari sinyal live"
          className="h-8 w-full rounded-md border border-border bg-background pr-2 pl-7 text-xs shadow-sm outline-none focus:ring-2 focus:ring-ring/50"
        />
      </div>
      {results.length > 0 ? (
        <div className="mt-1 overflow-hidden rounded-md border border-border bg-background shadow-md">
          {results.map((signal) => (
            <button
              key={signal.id}
              type="button"
              onClick={() => onSelect(signal)}
              className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent"
            >
              <span className="truncate">{signal.title}</span>
              <span className="shrink-0 text-[9px] text-muted-foreground">
                {categoryLabel[signal.category]}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
