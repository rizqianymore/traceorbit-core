import { useMemo, useState, type ReactNode } from "react"
import { distance } from "@turf/turf"
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Crosshair,
  ExternalLink,
  Link2,
  MapPin,
  Radar,
  ShieldAlert,
  X,
} from "lucide-react"

import {
  categoryColor,
  categoryLabel,
  formatWib,
  severityLabel,
  type LiveConnection,
  type LiveSignal,
} from "~/lib/live-types"
import { impactRadiusKm } from "~/lib/impact-zones"

function formatAge(occurredAt: string | null) {
  if (!occurredAt) return "—"
  const time = new Date(occurredAt).getTime()
  if (!Number.isFinite(time)) return "—"
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60_000))
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return `${hours} jam lalu`
  return `${Math.floor(hours / 24)} hari lalu`
}

function formatCoord(longitude: number, latitude: number) {
  return `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`
}

function locationPrecisionLabel(signal: LiveSignal) {
  if (signal.category !== "berita") return null
  const precision =
    signal.locationPrecision === "city"
      ? "perkiraan tingkat kota"
      : signal.locationPrecision === "area"
        ? "perkiraan tingkat wilayah"
        : signal.locationPrecision === "country"
          ? "perkiraan tingkat negara"
          : signal.locationPrecision === "query"
            ? "mengikuti wilayah pencarian"
            : "belum spesifik"
  const source =
    signal.locationSource === "title"
      ? "kata kunci judul"
      : signal.locationSource === "description"
        ? "kata kunci ringkasan"
        : signal.locationSource === "geocode"
          ? "geocoding"
          : signal.locationSource === "gdacs"
            ? "GDACS"
            : signal.locationSource === "fallback"
              ? "estimasi otomatis cakupan nasional"
              : "query pencarian"
  return { precision, source }
}

/* ------------------------------ SelectionPanel -------------------------- */

export function SelectionPanel({
  kind,
  color,
  icon,
  onClose,
  ariaLabel,
  children,
}: {
  kind: string
  color?: string
  icon?: ReactNode
  onClose: () => void
  ariaLabel: string
  children: ReactNode
}) {
  return (
    <aside
      aria-label={ariaLabel}
      className="flex h-full w-[21.5rem] max-w-[90vw] shrink-0 flex-col overflow-y-auto border-l border-border bg-background"
    >
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur">
        <span
          className="flex size-5 items-center justify-center rounded-md"
          style={
            color
              ? { backgroundColor: `${color}22`, color }
              : { color: "var(--muted-foreground)" }
          }
        >
          {icon ?? (
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: color ?? "currentColor" }}
            />
          )}
        </span>
        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-muted-foreground">
          {kind}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={ariaLabel}
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </aside>
  )
}

/* ------------------------------- PreviewPanel --------------------------- */

export function PreviewPanel({ signal }: { signal: LiveSignal }) {
  const severityTone =
    signal.severity === "critical"
      ? "border-red-400/40 bg-red-500/10 text-red-200"
      : signal.severity === "high"
        ? "border-orange-400/40 bg-orange-500/10 text-orange-200"
        : signal.severity === "medium"
          ? "border-amber-400/30 bg-amber-500/10 text-amber-200"
          : "border-white/10 bg-white/[0.04] text-muted-foreground"

  return (
    <section className="border-b border-border px-4 py-3">
      <div
        className="rounded-xl border border-border bg-white/[0.02] p-3"
        style={{
          borderLeftColor: categoryColor[signal.category],
          borderLeftWidth: 2,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-muted-foreground">
            {categoryLabel[signal.category]}
          </span>
          <span
            className={`rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${severityTone}`}
          >
            {severityLabel[signal.severity]}
          </span>
        </div>
        <p className="mt-1.5 text-base leading-tight font-medium text-foreground">
          {signal.metric}
        </p>
        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
          {signal.title}
        </p>
        <div className="mt-2 flex items-center gap-2 text-[9px] text-muted-foreground">
          <Clock className="size-2.5 shrink-0" />
          <span className="truncate">
            {formatWib(signal.occurredAt)} · {formatAge(signal.occurredAt)}
          </span>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------- ObjectDetails -------------------------- */

export function ObjectDetails({ signal }: { signal: LiveSignal }) {
  const precision = locationPrecisionLabel(signal)
  const radius = impactRadiusKm(signal)

  return (
    <section className="flex flex-col gap-2 border-b border-border px-4 py-3">
      <h3 className="text-[13px] leading-snug font-medium text-foreground">
        {signal.title}
      </h3>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {signal.detail}
      </p>
      {precision ? (
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Lokasi: {precision.precision}
          {" · "}sumber: {precision.source}
        </p>
      ) : null}
      {radius !== null ? (
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
          <Radar className="mt-0.5 size-3 shrink-0 text-orange-300" />
          <span>
            Zona terdampak otomatis: ± {radius} km dari titik sinyal (estimasi
            dari magnitudo, AQI, atau kata kunci berita).
          </span>
        </p>
      ) : null}
      {signal.url ? (
        <a
          href={signal.url}
          target="_blank"
          rel="noreferrer"
          className="mt-0.5 inline-flex w-fit items-center gap-1.5 text-[11px] font-medium text-foreground underline-offset-4 hover:underline"
        >
          Buka sumber
          <ExternalLink className="size-3" />
        </a>
      ) : null}
    </section>
  )
}

/* ------------------------------ PropertiesPanel ------------------------- */

export type PropertyItem = {
  label: string
  value: ReactNode
  mono?: boolean
}

export function PropertiesPanel({
  title = "Properti",
  items,
}: {
  title?: string
  items: PropertyItem[]
}) {
  return (
    <section className="border-b border-border px-4 py-3">
      <h4 className="mb-2 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
        <Crosshair className="size-3" />
        {title}
      </h4>
      <dl className="grid grid-cols-1 gap-1.5">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-start justify-between gap-3 rounded-lg bg-white/[0.025] px-2.5 py-1.5"
          >
            <dt className="shrink-0 text-[10px] text-muted-foreground">
              {item.label}
            </dt>
            <dd
              className={`min-w-0 text-right text-[10px] leading-snug text-foreground/90 ${
                item.mono ? "font-mono text-[9px]" : ""
              }`}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/* ------------------------------- MetadataPanel -------------------------- */

export function MetadataPanel({ signal }: { signal: LiveSignal }) {
  const [open, setOpen] = useState(false)

  const rows: Array<[string, string]> = [
    ["ID sinyal", signal.id],
    ["ID sumber", signal.sourceId],
    ["Asal data", signal.origin ?? "live"],
    ["Kategori", signal.category],
    ["Koordinat", `${signal.longitude}, ${signal.latitude}`],
    ["Waktu ISO", signal.occurredAt ?? "—"],
    ["URL sumber", signal.sourceUrl],
  ]

  return (
    <section className="border-b border-border px-4 py-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-1.5 text-left text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        {open ? (
          <ChevronDown className="size-3" />
        ) : (
          <ChevronRight className="size-3" />
        )}
        Metadata teknis
      </button>
      {open ? (
        <dl className="mt-2 flex flex-col gap-1 rounded-lg border border-border/70 bg-black/20 p-2.5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-[9px] text-muted-foreground">{label}</dt>
              <dd className="break-all font-mono text-[9px] leading-snug text-foreground/80">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}

/* ------------------------------ RelatedEntities ------------------------- */

type RelatedItem = {
  signal: LiveSignal
  distanceKm: number
}

export function RelatedEntities({
  signal,
  signals,
  onSelect,
}: {
  signal: LiveSignal
  signals: LiveSignal[]
  onSelect?: (signal: LiveSignal) => void
}) {
  const related = useMemo<RelatedItem[]>(() => {
    if (signal.longitude === null || signal.latitude === null) return []
    const origin: [number, number] = [signal.longitude, signal.latitude]
    const all = signals
      .filter(
        (other) =>
          other.id !== signal.id &&
          other.longitude !== null &&
          other.latitude !== null
      )
      .map((other) => ({
        signal: other,
        distanceKm: distance(
          origin,
          [other.longitude as number, other.latitude as number],
          { units: "kilometers" }
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)

    const nearby = all.filter((item) => item.distanceKm <= 400)
    return (nearby.length > 0 ? nearby : all).slice(0, 5)
  }, [signal, signals])

  if (signal.longitude === null || signal.latitude === null) return null

  return (
    <section className="px-4 py-3">
      <h4 className="mb-2 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
        <Link2 className="size-3" />
        Entitas terkait
        <span className="ml-auto font-normal text-muted-foreground/70">
          {related.length} terdekat
        </span>
      </h4>
      {related.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-3 text-center text-[10px] text-muted-foreground">
          Belum ada sinyal lain yang memiliki koordinat.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {related.map((item) => {
            const content = (
              <>
                <span
                  className="mt-0.5 size-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: categoryColor[item.signal.category],
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[10px] leading-snug text-foreground/90">
                    {item.signal.title}
                  </span>
                  <span className="mt-0.5 block text-[9px] text-muted-foreground">
                    {categoryLabel[item.signal.category]} ·{" "}
                    {severityLabel[item.signal.severity]}
                  </span>
                </span>
                <span className="shrink-0 text-[9px] tabular-nums text-muted-foreground">
                  {item.distanceKm < 10
                    ? `${item.distanceKm.toFixed(1)} km`
                    : `${Math.round(item.distanceKm)} km`}
                </span>
              </>
            )
            return (
              <li key={item.signal.id}>
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(item.signal)}
                    className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent"
                  >
                    {content}
                  </button>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg px-2 py-1.5">
                    {content}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-2 text-[9px] leading-relaxed text-muted-foreground/70">
        Jarak dihitung dari koordinat sinyal memakai Turf.js.
      </p>
    </section>
  )
}

/* ---------------------------- Connection details ------------------------ */

export function ConnectionDetails({
  connection,
  signals,
  onSelect,
}: {
  connection: LiveConnection
  signals: LiveSignal[]
  onSelect?: (signal: LiveSignal) => void
}) {
  const distanceKm = distance(connection.from, connection.to, {
    units: "kilometers",
  })
  const endpointSignals = useMemo(() => {
    const match = (point: [number, number]) =>
      signals
        .filter(
          (signal) =>
            signal.longitude !== null &&
            signal.latitude !== null &&
            Math.abs(signal.longitude - point[0]) < 0.02 &&
            Math.abs(signal.latitude - point[1]) < 0.02
        )
        .slice(0, 1)[0] ?? null
    return {
      from: match(connection.from),
      to: match(connection.to),
    }
  }, [connection.from, connection.to, signals])

  return (
    <>
      <section className="border-b border-border px-4 py-3">
        <div className="rounded-xl border border-border bg-white/[0.02] p-3">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Link2 className="size-3" style={{ color: connection.color }} />
            Relasi spasial
          </div>
          <p className="mt-1.5 text-[13px] leading-snug font-medium">
            {connection.label}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Dihitung dari koordinat sinyal live, bukan asumsi rute.
          </p>
        </div>
      </section>
      <PropertiesPanel
        title="Properti relasi"
        items={[
          {
            label: "Titik asal",
            value: formatCoord(...connection.from),
            mono: true,
          },
          {
            label: "Titik tujuan",
            value: formatCoord(...connection.to),
            mono: true,
          },
          {
            label: "Jarak",
            value: `${Math.round(distanceKm)} km`,
          },
          {
            label: "Tingkat risiko",
            value: severityLabel[connection.severity],
          },
        ]}
      />
      {endpointSignals.from || endpointSignals.to ? (
        <section className="border-b border-border px-4 py-3">
          <h4 className="mb-2 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
            <MapPin className="size-3" />
            Entitas pada relasi
          </h4>
          <div className="flex flex-col gap-1">
            {[endpointSignals.from, endpointSignals.to]
              .filter((signal): signal is LiveSignal => Boolean(signal))
              .map((signal) => (
                <button
                  key={signal.id}
                  type="button"
                  disabled={!onSelect}
                  onClick={() => onSelect?.(signal)}
                  className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent disabled:cursor-default"
                >
                  <span
                    className="mt-0.5 size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: categoryColor[signal.category] }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[10px] text-foreground/90">
                    {signal.title}
                  </span>
                  <ShieldAlert className="size-3 shrink-0 text-muted-foreground" />
                </button>
              ))}
          </div>
        </section>
      ) : null}
      <section className="border-b border-border px-4 py-3">
        <p className="text-[9px] leading-relaxed text-muted-foreground/70">
          Relasi dipilih dari layer koneksi live. Tutup panel untuk kembali ke
          peta.
        </p>
      </section>
    </>
  )
}
