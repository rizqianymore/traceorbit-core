import { buildCirclePolygon, detectNewsRegion } from "~/lib/news-geo"
import type { LiveSeverity, LiveSignal } from "~/lib/live-types"
import type { RedZonePlanData, RedZoneRing } from "~/lib/red-zones"

export type RedZoneRequest = {
  active: boolean
  area: string
  areaShort: string
  hazard: string
  searchQuery: string
  longitude: number
  latitude: number
}

type Venue = {
  keywords: string[]
  name: string
  short: string
  searchArea: string
  longitude: number
  latitude: number
}

const VENUES: Venue[] = [
  {
    keywords: [
      "dpr ri",
      "gedung dpr",
      "kompleks dpr",
      "dpr",
      "senayan",
      "parlemen",
      "mpr",
    ],
    name: "DPR RI, Senayan, Jakarta",
    short: "DPR RI",
    searchArea: "Jakarta",
    longitude: 106.8027,
    latitude: -6.218,
  },
  {
    keywords: ["istana negara", "istana merdeka", "istana presiden", "istana"],
    name: "Istana Presiden, Jakarta",
    short: "Istana",
    searchArea: "Jakarta",
    longitude: 106.834,
    latitude: -6.1703,
  },
  {
    keywords: ["monas", "medan merdeka", "bundaran hi", "thamrin"],
    name: "Monas, Jakarta",
    short: "Monas",
    searchArea: "Jakarta",
    longitude: 106.8272,
    latitude: -6.1754,
  },
  {
    keywords: ["kpk", "kejagung", "mahkamah agung"],
    name: "Kawasan Cempaka Putih, Jakarta",
    short: "Jakarta Pusat",
    searchArea: "Jakarta",
    longitude: 106.8705,
    latitude: -6.1838,
  },
]

const HAZARD_DEFS: Array<{
  hazard: string
  pattern: RegExp
  radii: [number, number, number]
  searchLabel: string
}> = [
  {
    hazard: "Banjir",
    pattern: /\b(banjir|genangan|banjir bandang|rob)\b/i,
    radii: [2, 4, 7],
    searchLabel: "banjir",
  },
  {
    hazard: "Longsor",
    pattern: /\b(longsor|tanah longsor|gerakan tanah)\b/i,
    radii: [4, 9, 15],
    searchLabel: "longsor",
  },
  {
    hazard: "Gempa & tsunami",
    pattern: /\b(gempa|tsunami|gempa bumi)\b/i,
    radii: [12, 28, 50],
    searchLabel: "gempa",
  },
  {
    hazard: "Kebakaran & asap",
    pattern: /\b(kebakaran|karhutla|asap|kebakaran hutan)\b/i,
    radii: [4.5, 10, 18],
    searchLabel: "kebakaran",
  },
  {
    hazard: "Cuaca ekstrem",
    pattern:
      /\b(cuaca ekstrem|badai|angin kencang|puting beliung|hujan deras)\b/i,
    radii: [5, 11, 20],
    searchLabel: "cuaca ekstrem",
  },
  {
    hazard: "Kualitas udara",
    pattern: /\b(polusi|aqi|kualitas udara|asap|pm2\.?5)\b/i,
    radii: [5, 12, 22],
    searchLabel: "polusi udara",
  },
  {
    hazard: "Kerusuhan",
    pattern: /\b(demo|protes|kerusuhan|mogok|konflik|bentrok)\b/i,
    radii: [1.5, 3.5, 6],
    searchLabel: "demo",
  },
  {
    hazard: "Ancaman siber",
    pattern: /\b(siber|cyber|peretasan|ransomware|kebocoran data)\b/i,
    radii: [3, 7, 12],
    searchLabel: "siber",
  },
]

const REDZONE_INTENT =
  /\b(zona\s+merah|red\s*zone|redzone|daerah\s+merah|area\s+merah|zona\s+bahaya|palantir\s*style)\b/i
const MAKE_INTENT =
  /\b(buat|buatkan|bikin|bikinkan|gambar|gambarkan|tampilkan|tunjukkan|aktifkan|tandai|demo|simulasikan|pasang|fokus|fokuskan)\b/i
const QUESTION_ONLY =
  /\b(apa\s+itu|jelaskan|maksudnya|definisi|bagaimana\s+cara)\b/i

function matchVenue(text: string): Venue | undefined {
  const lower = text.toLowerCase()
  return VENUES.find((venue) =>
    venue.keywords.some((keyword) => {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lower)
    })
  )
}

/**
 * Deteksi permintaan membuat zona merah ala Palantir di peta untuk wilayah
 * dan ancaman tertentu (mis. "buat zona merah banjir di DPR").
 */
export function planRedZone(message: string): RedZoneRequest {
  const text = message.trim()
  const empty: RedZoneRequest = {
    active: false,
    area: "Jakarta",
    areaShort: "Jakarta",
    hazard: "Multi-ancaman",
    searchQuery: "Indonesia",
    longitude: 106.8456,
    latitude: -6.2088,
  }
  if (!text || !REDZONE_INTENT.test(text) || QUESTION_ONLY.test(text)) {
    return empty
  }
  if (
    !MAKE_INTENT.test(text) &&
    !/\b(di|untuk|wilayah|kawasan|sekitar)\b/i.test(text)
  ) {
    return empty
  }

  const hazardDef = HAZARD_DEFS.find((def) => def.pattern.test(text)) ?? null
  const hazard = hazardDef?.hazard ?? "Multi-ancaman"

  const venue = matchVenue(text)
  const region = detectNewsRegion(text)
  let area: string
  let areaShort: string
  let longitude: number
  let latitude: number
  let searchArea: string
  if (venue) {
    area = venue.name
    areaShort = venue.short
    searchArea = venue.searchArea
    longitude = venue.longitude
    latitude = venue.latitude
  } else if (region) {
    area = region.region
    areaShort = region.region
    searchArea = region.region
    longitude = region.longitude
    latitude = region.latitude
  } else {
    // Default demo: pusat Jakarta.
    area = "Jakarta (default demo)"
    areaShort = "Jakarta"
    searchArea = "Jakarta"
    longitude = 106.8456
    latitude = -6.2088
  }

  return {
    active: true,
    area,
    areaShort,
    hazard,
    searchQuery: hazardDef
      ? `${hazardDef.searchLabel} ${searchArea}`
      : `ancaman ${searchArea}`,
    longitude,
    latitude,
  }
}

function distanceKm(lon1: number, lat1: number, lon2: number, lat2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function hazardPattern(hazard: string) {
  return HAZARD_DEFS.find((def) => def.hazard === hazard)?.pattern ?? null
}

/**
 * Bangun 3 lapis poligon zona merah (inti, tekanan, perimeter) sebagai
 * estimasi visual radius risiko. Tidak menghapus sinyal atau zona lain.
 */
export function buildRedZonePlan(
  request: RedZoneRequest,
  signals: LiveSignal[],
  options: { searchCount?: number } = {}
): RedZonePlanData | null {
  if (!request.active) return null
  const hazardDef =
    HAZARD_DEFS.find((def) => def.hazard === request.hazard) ?? null
  const radii = hazardDef?.radii ?? [4, 9, 16]
  const pattern = hazardPattern(request.hazard)

  const related = signals.filter((signal) => {
    if (signal.longitude === null || signal.latitude === null) return false
    if (signal.category === "penerbangan" || signal.category === "pasar") {
      return false
    }
    if (
      distanceKm(
        request.longitude,
        request.latitude,
        signal.longitude,
        signal.latitude
      ) > 80
    ) {
      return false
    }
    if (!pattern)
      return signal.severity === "critical" || signal.severity === "high"
    return pattern.test(`${signal.title} ${signal.detail}`)
  })

  const rings: RedZoneRing[] = [
    {
      id: "ring-1",
      ring: 1,
      label: "Inti terdampak",
      radiusKm: radii[0],
      color: "#ef4444",
      fillOpacity: 0.24,
      severity: "critical",
    },
    {
      id: "ring-2",
      ring: 2,
      label: "Zona waspada",
      radiusKm: radii[1],
      color: "#dc2626",
      fillOpacity: 0.14,
      severity: "high",
    },
    {
      id: "ring-3",
      ring: 3,
      label: "Perimeter pemantauan",
      radiusKm: radii[2],
      color: "#991b1b",
      fillOpacity: 0.07,
      severity: "medium",
    },
  ]

  const idBase = `zona-merah-${request.areaShort}-${request.hazard}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
  const features: GeoJSON.Feature[] = rings
    .slice()
    .reverse()
    .map((ring) => ({
      type: "Feature" as const,
      properties: {
        id: `${idBase}-${ring.id}`,
        ring: ring.ring,
        label: `${ring.label} · ${request.hazard} · ${request.area}`,
        area: request.area,
        hazard: request.hazard,
        radiusKm: ring.radiusKm,
        color: ring.color,
        fillOpacity: ring.fillOpacity,
        severity: ring.severity,
      },
      geometry: buildCirclePolygon(
        request.longitude,
        request.latitude,
        ring.radiusKm,
        64
      ),
    }))

  const basisParts = [
    `pusat ${request.area}`,
    `${related.length} sinyal terkait dalam 80 km`,
  ]
  if (options.searchCount) {
    basisParts.push(`${options.searchCount} berita terkini`)
  }
  basisParts.push("radius estimasi visual, bukan batas resmi")

  return {
    title: `Zona merah · ${request.hazard} · ${request.areaShort}`,
    area: request.area,
    hazard: request.hazard,
    basis: basisParts.join(" · "),
    center: [request.longitude, request.latitude],
    maxRadiusKm: radii[2],
    zones: rings,
    features: { type: "FeatureCollection", features },
    createdAt: new Date().toISOString(),
  }
}
