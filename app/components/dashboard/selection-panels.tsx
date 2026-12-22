import { ExternalLink, X } from "lucide-react"

import {
  categoryColor,
  categoryLabel,
  formatWib,
  severityLabel,
  type LiveConnection,
  type LiveSignal,
} from "~/lib/live-types"
import { impactRadiusKm } from "~/lib/impact-zones"

export function SelectionPanels({
  signal,
  connection,
  onCloseSignal,
  onCloseConnection,
}: {
  signal: LiveSignal | null
  connection: LiveConnection | null
  onCloseSignal: () => void
  onCloseConnection: () => void
}) {
  if (!signal && !connection) return null

  return (
    <aside className="flex h-full w-80 max-w-[85vw] shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-background p-4">
      {signal ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: categoryColor[signal.category] }}
              />
              {categoryLabel[signal.category]} ·{" "}
              {severityLabel[signal.severity]}
            </span>
            <button
              type="button"
              onClick={onCloseSignal}
              aria-label="Tutup detail sinyal"
              className="-mt-0.5 -mr-1 flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <p className="mt-2 text-sm leading-snug font-medium">
            {signal.title}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {signal.metric} · {signal.source} · {formatWib(signal.occurredAt)}
          </p>
          {signal.category === "berita" && signal.locationPrecision ? (
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Lokasi:{" "}
              {signal.locationPrecision === "city"
                ? "perkiraan tingkat kota"
                : signal.locationPrecision === "area"
                  ? "perkiraan tingkat wilayah"
                  : signal.locationPrecision === "country"
                    ? "perkiraan tingkat negara"
                    : signal.locationPrecision === "query"
                      ? "mengikuti wilayah pencarian"
                      : "belum spesifik"}
              {" · "}sumber:{" "}
              {signal.locationSource === "title"
                ? "kata kunci judul"
                : signal.locationSource === "geocode"
                  ? "geocoding"
                  : signal.locationSource === "gdacs"
                    ? "GDACS"
                    : "query pencarian"}
            </p>
          ) : null}
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {signal.detail}
          </p>
          {impactRadiusKm(signal) !== null ? (
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Zona terdampak otomatis: ± {impactRadiusKm(signal)} km dari titik
              sinyal (estimasi dari magnitudo, AQI, atau kata kunci berita).
            </p>
          ) : null}
          {signal.url ? (
            <a
              href={signal.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
              Buka sumber
              <ExternalLink className="size-3" />
            </a>
          ) : null}
        </div>
      ) : null}

      {connection && !signal ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: connection.color }}
              />
              Relasi spasial
            </span>
            <button
              type="button"
              onClick={onCloseConnection}
              aria-label="Tutup detail relasi"
              className="-mt-0.5 -mr-1 flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <p className="mt-2 text-sm font-medium">{connection.label}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Dihitung dari koordinat sinyal live, bukan asumsi rute.
          </p>
        </div>
      ) : null}
    </aside>
  )
}
