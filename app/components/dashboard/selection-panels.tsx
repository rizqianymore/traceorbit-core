import { ExternalLink, MapPin, X } from "lucide-react"

import {
  categoryColor,
  categoryLabel,
  formatWib,
  severityLabel,
  type LiveConnection,
  type LiveSignal,
} from "~/lib/live-types"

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
  if (!signal && !connection) return null

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-background p-4 max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-40 max-md:max-w-[85vw]">
      <div className="flex items-center justify-between border-b border-border pb-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          {signal ? "Detail sinyal" : "Relasi spasial"}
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
              {categoryLabel[signal.category]} ·{" "}
              {severityLabel[signal.severity]}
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
              Properti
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
                  : "-"}
              </dd>
              <dt className="text-muted-foreground">Tingkat</dt>
              <dd className="text-right font-medium text-foreground">
                {severityLabel[signal.severity]}
              </dd>
            </dl>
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
            Dihitung secara presisi dari koordinat sinyal live, bukan asumsi
            rute.
          </p>
        </div>
      ) : null}
    </aside>
  )
}
