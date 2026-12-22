import type { LiveSeverity, LiveSignal } from "~/lib/live-types"
import { categoryColor, severityWeight } from "~/lib/live-types"
import { buildCirclePolygon } from "~/lib/news-geo"

export type ImpactZone = {
  id: string
  signalId: string
  category: LiveSignal["category"]
  severity: LiveSeverity
  color: string
  radiusKm: number
  longitude: number
  latitude: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function parseMagnitude(signal: LiveSignal): number | null {
  const match = `${signal.metric} ${signal.title}`.match(
    /\bM\s*(\d+(?:[.,]\d+)?)/i
  )
  if (!match) return null
  const value = Number.parseFloat(match[1].replace(",", "."))
  return Number.isFinite(value) ? value : null
}

function parseAqi(signal: LiveSignal): number | null {
  const match = signal.metric.match(/AQI\s*(\d+)/i)
  if (!match) return null
  const value = Number.parseInt(match[1], 10)
  return Number.isFinite(value) ? value : null
}

function newsRadiusKm(signal: LiveSignal): number {
  const text = `${signal.title} ${signal.detail}`.toLowerCase()
  const severity = signal.severity
  // Radius berita dibuat lokal per kejadian, bukan memblok satu kota penuh.
  if (/tsunami|banjir bandang|longsor|letusan/.test(text)) {
    return severity === "critical"
      ? 22
      : severity === "high"
        ? 14
        : severity === "medium"
          ? 9
          : 5
  }
  if (/banjir|genangan|rob/.test(text)) {
    return severity === "critical"
      ? 9
      : severity === "high"
        ? 6
        : severity === "medium"
          ? 4
          : 2
  }
  if (/kebakaran|karhutla|asap|badai|cuaca ekstrem/.test(text)) {
    return severity === "critical"
      ? 16
      : severity === "high"
        ? 11
        : severity === "medium"
          ? 7
          : 4
  }
  if (/demo|mogok|kerusuhan|konflik|perang|serangan/.test(text)) {
    return severity === "critical"
      ? 5
      : severity === "high"
        ? 3.5
        : severity === "medium"
          ? 2.5
          : 1.5
  }
  return severity === "critical"
    ? 18
    : severity === "high"
      ? 12
      : severity === "medium"
        ? 8
        : 4
}

/**
 * Perkiraan radius terdampak (km) yang dihitung otomatis dari data sinyal.
 * - Gempa: skala magnitudo (makin besar makin luas).
 * - Cuaca: AQI dan tingkat keparahan.
 * - Berita: kata kunci bencana/insiden + tingkat keparahan.
 * Mengembalikan null untuk sinyal yang tidak punya dimensi wilayah
 * (penerbangan, pasar).
 */
export function impactRadiusKm(signal: LiveSignal): number | null {
  if (signal.category === "penerbangan" || signal.category === "pasar") {
    return null
  }
  if (signal.category === "gempa") {
    const magnitude = parseMagnitude(signal)
    if (magnitude === null) {
      return signal.severity === "critical" ? 150 : 80
    }
    // M4.5 ≈ 25 km, M5.5 ≈ 56 km, M6.5 ≈ 125 km, M7.5 ≈ 280 km
    return Math.round(clamp(25 * 10 ** (0.35 * (magnitude - 4.5)), 15, 350))
  }
  if (signal.category === "cuaca") {
    const aqi = parseAqi(signal)
    if (aqi !== null) {
      if (aqi >= 200) return 90
      if (aqi >= 150) return 65
      if (aqi >= 100) return 45
    }
    if (signal.severity === "critical") return 80
    if (signal.severity === "high") return 60
    if (signal.severity === "medium") return 40
    return 22
  }
  if (signal.category === "siber") {
    if (signal.severity === "critical") return 35
    if (signal.severity === "high") return 25
    return 15
  }
  return newsRadiusKm(signal)
}

/**
 * Bangun zona terdampak dari sinyal yang tampil di peta. Zona dengan
 * kategori & koordinat sama digabung memakai radius terbesar.
 */
export function buildImpactZones(
  signals: LiveSignal[],
  limit = 24
): GeoJSON.FeatureCollection {
  const sorted = [...signals]
    .filter((signal) => signal.longitude !== null && signal.latitude !== null)
    .sort((a, b) => severityWeight[a.severity] - severityWeight[b.severity])

  const grouped = new Map<
    string,
    {
      signal: LiveSignal
      longitude: number
      latitude: number
      radiusKm: number
      severity: LiveSeverity
    }
  >()

  for (const signal of sorted) {
    const radiusKm = impactRadiusKm(signal)
    if (radiusKm === null) continue
    const longitude = signal.longitude as number
    const latitude = signal.latitude as number
    const key = `${signal.category}:${longitude.toFixed(2)}:${latitude.toFixed(2)}`
    const existing = grouped.get(key)
    if (!existing) {
      grouped.set(key, {
        signal,
        longitude,
        latitude,
        radiusKm,
        severity: signal.severity,
      })
    } else {
      existing.radiusKm = Math.max(existing.radiusKm, radiusKm)
      if (severityWeight[signal.severity] < severityWeight[existing.severity]) {
        existing.signal = signal
        existing.severity = signal.severity
      }
    }
  }

  const features: GeoJSON.Feature[] = []
  for (const [key, entry] of grouped) {
    if (features.length >= limit) break
    features.push({
      type: "Feature",
      properties: {
        id: entry.signal.id,
        zoneKey: key,
        category: entry.signal.category,
        color: categoryColor[entry.signal.category],
        severity: entry.severity,
        radiusKm: entry.radiusKm,
      },
      geometry: buildCirclePolygon(
        entry.longitude,
        entry.latitude,
        entry.radiusKm
      ),
    })
  }

  return { type: "FeatureCollection", features }
}
