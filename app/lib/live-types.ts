export type LiveCategory =
  "gempa" | "cuaca" | "penerbangan" | "pasar" | "berita" | "siber"

export type LiveSeverity = "critical" | "high" | "medium" | "low"

export type LiveSignal = {
  id: string
  category: LiveCategory
  sourceId: string
  source: string
  sourceUrl: string
  title: string
  detail: string
  url: string | null
  occurredAt: string | null
  severity: LiveSeverity
  metric: string
  longitude: number | null
  latitude: number | null

  bearing?: number | null

  origin?: "live" | "search"

  locationPrecision?: "city" | "area" | "country" | "query" | "unknown"

  locationSource?:
    "title" | "description" | "geocode" | "query" | "gdacs" | "fallback"
}

export type LiveSource = {
  id: string
  name: string
  url: string
  category: LiveCategory
  note: string
  ok: boolean
  itemCount: number
  latencyMs: number | null
  lastSuccessAt: string | null
  error: string | null
  ttlSeconds: number
}

export type LiveConnection = {
  id: string
  from: [number, number]
  to: [number, number]
  label: string
  color: string
  severity: LiveSeverity
}

export type LiveSnapshot = {
  generatedAt: string
  timezone: string
  summary: {
    signals: number
    critical: number
    high: number
    sourcesOnline: number
    sourcesTotal: number
    medianLatencyMs: number | null
    lastSignalAt: string | null
    aircraft: number
    earthquakes: number
    headlines: number
  }
  sources: LiveSource[]
  signals: LiveSignal[]
  connections: LiveConnection[]
}

export const categoryLabel: Record<LiveCategory, string> = {
  gempa: "Gempa",
  cuaca: "Cuaca",
  penerbangan: "Penerbangan",
  pasar: "Pasar",
  berita: "Berita",
  siber: "Siber",
}

export const categoryColor: Record<LiveCategory, string> = {
  gempa: "#f87171",
  cuaca: "#38bdf8",
  penerbangan: "#a78bfa",
  pasar: "#fbbf24",
  berita: "#34d399",
  siber: "#fb7185",
}

export const severityLabel: Record<LiveSeverity, string> = {
  critical: "Kritis",
  high: "Tinggi",
  medium: "Sedang",
  low: "Rendah",
}

export const severityWeight: Record<LiveSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

const wibFormatterCache = new Map<string, Intl.DateTimeFormat>()

function getWibFormatter(options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(
    Object.keys(options)
      .sort()
      .map((k) => [k, options[k as keyof Intl.DateTimeFormatOptions]])
  )
  let formatter = wibFormatterCache.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      ...options,
    })
    wibFormatterCache.set(key, formatter)
  }
  return formatter
}

export function formatWib(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = {}
): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return getWibFormatter(options).format(date) + " WIB"
}

export function mergeLiveSnapshots(
  core: LiveSnapshot,
  withNews: LiveSnapshot | null
): LiveSnapshot {
  if (!withNews) return core
  const coreSignals = core.signals.filter(
    (signal) => signal.category !== "berita"
  )
  const newsSignals = withNews.signals.filter(
    (signal) => signal.category === "berita"
  )
  const signals = [...coreSignals, ...newsSignals].sort((a, b) => {
    const risk = severityWeight[a.severity] - severityWeight[b.severity]
    if (risk !== 0) return risk
    return (
      new Date(b.occurredAt ?? 0).getTime() -
      new Date(a.occurredAt ?? 0).getTime()
    )
  })
  const newsSourceIds = new Set(
    withNews.sources
      .filter((source) => source.category === "berita")
      .map((source) => source.id)
  )
  const sources = [
    ...core.sources.filter((source) => !newsSourceIds.has(source.id)),
    ...withNews.sources.filter((source) => source.category === "berita"),
  ]
  const lastSignalAt = signals.reduce<string | null>((latest, signal) => {
    if (!signal.occurredAt) return latest
    if (!latest) return signal.occurredAt
    return new Date(signal.occurredAt) > new Date(latest)
      ? signal.occurredAt
      : latest
  }, null)
  return {
    ...core,
    summary: {
      ...core.summary,
      signals: signals.length,
      critical: signals.filter((signal) => signal.severity === "critical")
        .length,
      high: signals.filter((signal) => signal.severity === "high").length,
      sourcesOnline: sources.filter((source) => source.ok).length,
      sourcesTotal: sources.length,
      lastSignalAt,
      headlines: newsSignals.length,
    },
    sources,
    signals,
    connections: core.connections,
  }
}
