export type LiveCategory =
  | "gempa"
  | "cuaca"
  | "penerbangan"
  | "pasar"
  | "berita"
  | "siber"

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
  /** Aircraft heading in degrees, used to rotate the plane marker. */
  bearing?: number | null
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

export function formatWib(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = {}
): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    ...options,
  }).format(date) + " WIB"
}
