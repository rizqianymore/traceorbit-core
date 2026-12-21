import { ExternalLink, X } from "lucide-react"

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
  onCloseSignal: () => void
  onCloseConnection: () => void
}) {
  if (!signal && !connection) return null

  return (
    <div className="absolute bottom-16 left-1/2 z-10 flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 flex-col gap-2">
      {signal ? (
        <div className="w-full rounded-md border border-border bg-background/95 px-3 py-2.5 shadow-md backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] tracking-wide text-muted-foreground uppercase">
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
              className="-mt-0.5 -mr-1 flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </div>
          <p className="mt-1 text-xs font-medium">{signal.title}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {signal.metric} · {signal.source} · {formatWib(signal.occurredAt)}
          </p>
          <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
            {signal.detail}
          </p>
          {signal.url ? (
            <a
              href={signal.url}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
            >
              Buka sumber
              <ExternalLink className="size-2.5" />
            </a>
          ) : null}
        </div>
      ) : null}

      {connection && !signal ? (
        <div className="w-full rounded-md border border-border bg-background/95 px-3 py-2 shadow-md backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] tracking-wide text-muted-foreground uppercase">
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
              className="-mt-0.5 -mr-1 flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </div>
          <p className="mt-1 text-xs font-medium">{connection.label}</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Dihitung dari koordinat sinyal live, bukan asumsi rute.
          </p>
        </div>
      ) : null}
    </div>
  )
}
