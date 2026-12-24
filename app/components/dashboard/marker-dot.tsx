import { Plane } from "lucide-react"

import { categoryColor, type LiveSignal } from "~/lib/live-types"

export function hasCoords(
  signal: LiveSignal
): signal is LiveSignal & { longitude: number; latitude: number } {
  return signal.longitude !== null && signal.latitude !== null
}

export function MarkerDot({
  signal,
  selected,
  labelVisible,
  searchResult = false,
}: {
  signal: LiveSignal
  selected: boolean
  labelVisible: boolean
  searchResult?: boolean
}) {
  const color = categoryColor[signal.category]
  const size = selected ? "size-4" : "size-2.5"

  if (signal.category === "penerbangan") {
    return (
      <div className="group flex items-center gap-1.5">
        <span
          className="flex size-5 items-center justify-center rounded-full border border-background/70 bg-background/80 shadow-sm backdrop-blur"
          style={{ color }}
        >
          <Plane
            className="size-3"
            style={{
              transform: `rotate(${(signal.bearing ?? 0) - 45}deg)`,
            }}
          />
        </span>
        <span
          className={`max-w-[180px] truncate rounded-md border border-border bg-background/95 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground shadow-sm backdrop-blur ${
            labelVisible ? "" : "hidden group-hover:block"
          }`}
        >
          {signal.title}
        </span>
      </div>
    )
  }

  const pulse =
    (signal.category === "gempa" ||
      (signal.category === "berita" &&
        (signal.severity === "critical" || signal.severity === "high"))) &&
    (signal.severity === "critical" || signal.severity === "high")

  return (
    <div className="group flex items-center gap-1.5">
      <span className="relative flex shrink-0 items-center justify-center">
        {searchResult ? (
          <span
            className="absolute size-6 animate-pulse rounded-full opacity-30"
            style={{ backgroundColor: color }}
          />
        ) : null}
        {pulse ? (
          <span
            className="absolute size-4 animate-ping rounded-full opacity-40"
            style={{ backgroundColor: color }}
          />
        ) : null}
        <span
          className={`relative rounded-full border border-background ${size} ${
            searchResult ? "ring-2 ring-amber-300/80" : ""
          }`}
          style={{ backgroundColor: color }}
        />
        {selected ? (
          <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
        ) : null}
      </span>
      <span
        className={`max-w-[190px] truncate rounded-md border border-border bg-background/95 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground shadow-sm backdrop-blur ${
          labelVisible ? "" : "hidden group-hover:block"
        }`}
      >
        {signal.category === "gempa"
          ? signal.metric
          : signal.category === "cuaca"
            ? signal.metric.split(" · ")[0]
            : signal.title}
      </span>
    </div>
  )
}
