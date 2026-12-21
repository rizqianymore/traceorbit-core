import type {
  LiveCategory,
  LiveConnection,
  LiveSeverity,
  LiveSignal,
  LiveSnapshot,
  LiveSource,
} from "~/lib/live-types"
import { categoryColor, severityWeight } from "~/lib/live-types"

const USER_AGENT =
  "TraceOrbit/1.0 (live situational dashboard; +https://traceorbit.id)"
const TIMEZONE = "Asia/Jakarta"

const SOURCE_DEFS = [
  {
    id: "bmkg",
    name: "BMKG Gempa",
    url: "https://data.bmkg.go.id/gempaterkini/",
    category: "gempa" as LiveCategory,
    note: "Gempa terkini resmi BMKG",
    ttl: 60,
  },
  {
    id: "open-meteo",
    name: "Open-Meteo",
    url: "https://open-meteo.com/",
    category: "cuaca" as LiveCategory,
    note: "Cuaca & kualitas udara per titik",
    ttl: 900,
  },
  {
    id: "opensky",
    name: "OpenSky Network",
    url: "https://opensky-network.org/",
    category: "penerbangan" as LiveCategory,
    note: "Posisi pesawat dari ADS-B",
    ttl: 300,
  },
  {
    id: "frankfurter",
    name: "Frankfurter / ECB",
    url: "https://frankfurter.app/",
    category: "pasar" as LiveCategory,
    note: "Kurs referensi bank sentral Eropa",
    ttl: 3600,
  },
  {
    id: "cisa-kev",
    name: "CISA KEV",
    url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    category: "siber" as LiveCategory,
    note: "Kerentanan yang sudah dieksploitasi",
    ttl: 21600,
  },
  {
    id: "antara-ekonomi",
    name: "Antara Ekonomi",
    url: "https://www.antaranews.com/rss/ekonomi.xml",
    category: "berita" as LiveCategory,
    note: "Kanal RSS ekonomi Antara",
    ttl: 600,
  },
  {
    id: "antara-top",
    name: "Antara Top News",
    url: "https://www.antaranews.com/rss/top-news.xml",
    category: "berita" as LiveCategory,
    note: "Kanal RSS berita utama Antara",
    ttl: 600,
  },
  {
    id: "cnbc-market",
    name: "CNBC Market",
    url: "https://www.cnbcindonesia.com/market/rss",
    category: "berita" as LiveCategory,
    note: "Kanal RSS pasar CNBC Indonesia",
    ttl: 600,
  },
  {
    id: "tempo-bisnis",
    name: "Tempo Bisnis",
    url: "https://rss.tempo.co/bisnis",
    category: "berita" as LiveCategory,
    note: "Kanal RSS bisnis Tempo",
    ttl: 600,
  },
  {
    id: "tempo-nasional",
    name: "Tempo Nasional",
    url: "https://rss.tempo.co/nasional",
    category: "berita" as LiveCategory,
    note: "Kanal RSS nasional Tempo",
    ttl: 600,
  },
  {
    id: "katadata",
    name: "Katadata",
    url: "https://katadata.co.id/rss",
    category: "berita" as LiveCategory,
    note: "Kanal RSS ekonomi & industri Katadata",
    ttl: 600,
  },
  {
    id: "cnbc-news",
    name: "CNBC News",
    url: "https://www.cnbcindonesia.com/news/rss",
    category: "berita" as LiveCategory,
    note: "Kanal RSS berita CNBC Indonesia",
    ttl: 600,
  },
] as const

type SourceDef = (typeof SOURCE_DEFS)[number]

type SourceState = {
  ok: boolean
  itemCount: number
  latencyMs: number | null
  lastSuccessAt: string | null
  error: string | null
}

type CacheEntry = {
  value: LiveSignal[]
  at: number
}

const cache = new Map<string, CacheEntry>()
const inflight = new Map<string, Promise<LiveSignal[]>>()
const sourceState = new Map<string, SourceState>()

function errorMessage(error: unknown) {
  if (error instanceof Error) {
    const cause = (error as { cause?: { code?: string; message?: string } })
      .cause
    const detail = cause?.code ?? cause?.message
    return detail ? `${error.message} (${detail})` : error.message
  }
  return String(error)
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12_000
) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          "User-Agent": USER_AGENT,
          Accept:
            "application/json, application/rss+xml, application/xml, text/xml, */*",
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} dari ${new URL(url).host}`)
      }
      return response
    } catch (error) {
      const retryable =
        error instanceof Error &&
        (error.name === "TypeError" || error.name === "AbortError")
      if (attempt === 0 && retryable) {
        await new Promise((resolve) => setTimeout(resolve, 400))
        continue
      }
      throw error
    }
  }
  throw new Error("Permintaan gagal")
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetchWithTimeout(url)
  return (await response.json()) as T
}

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10))
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
}

function severityFromMagnitude(magnitude: number): LiveSeverity {
  if (magnitude >= 6.5) return "critical"
  if (magnitude >= 5.5) return "high"
  if (magnitude >= 4.5) return "medium"
  return "low"
}

function toIso(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function haversineKm(
  from: [number, number],
  to: [number, number]
): number {
  const toRad = (value: number) => (value * Math.PI) / 180
  const [lon1, lat1] = from
  const [lon2, lat2] = to
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

async function runSource(
  def: SourceDef,
  loader: () => Promise<LiveSignal[]>
): Promise<LiveSignal[]> {
  const now = Date.now()
  const hit = cache.get(def.id)
  if (hit && now - hit.at < def.ttl * 1000) {
    return hit.value
  }

  const running = inflight.get(def.id)
  if (running) return running

  const promise = (async () => {
    const started = now
    try {
      const value = await loader()
      cache.set(def.id, { value, at: Date.now() })
      sourceState.set(def.id, {
        ok: true,
        itemCount: value.length,
        latencyMs: Date.now() - started,
        lastSuccessAt: new Date().toISOString(),
        error: null,
      })
      return value
    } catch (error) {
      const previous = cache.get(def.id)
      const priorState = sourceState.get(def.id)
      sourceState.set(def.id, {
        ok: false,
        itemCount: previous?.value.length ?? 0,
        latencyMs: null,
        lastSuccessAt: priorState?.lastSuccessAt ?? null,
        error: errorMessage(error),
      })
      return previous?.value ?? []
    } finally {
      inflight.delete(def.id)
    }
  })()

  inflight.set(def.id, promise)
  return promise
}

/* ---------------------------------- BMKG --------------------------------- */

type BmkgQuake = {
  Tanggal?: string
  Jam?: string
  DateTime?: string
  Coordinates?: string
  Magnitude?: string
  Kedalaman?: string
  Wilayah?: string
  Potensi?: string
  Dirasakan?: string
}

function parseQuake(quake: BmkgQuake): LiveSignal | null {
  const [rawLat, rawLon] = (quake.Coordinates ?? "").split(",")
  const latitude = Number.parseFloat(rawLat ?? "")
  const longitude = Number.parseFloat(rawLon ?? "")
  const magnitude = Number.parseFloat(quake.Magnitude ?? "")
  const occurredAt = toIso(quake.DateTime)
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(magnitude) ||
    !occurredAt
  ) {
    return null
  }

  const region = quake.Wilayah?.trim() || "Wilayah tidak dilaporkan"
  const depth = quake.Kedalaman?.trim() || "tidak dilaporkan"
  const potential = quake.Potensi?.trim() || "Tidak ada keterangan potensi"
  const felt = quake.Dirasakan?.trim()

  return {
    id: `bmkg-${occurredAt}-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
    category: "gempa",
    sourceId: "bmkg",
    source: "BMKG",
    sourceUrl: "https://data.bmkg.go.id/gempaterkini/",
    title: `M ${magnitude.toFixed(1)} · ${region}`,
    detail: [
      `Kedalaman ${depth}.`,
      potential,
      felt ? `Dirasakan: ${felt}.` : null,
    ]
      .filter(Boolean)
      .join(" "),
    url: "https://www.bmkg.go.id/gempabumi/gempabumi-terkini.bmkg",
    occurredAt,
    severity: severityFromMagnitude(magnitude),
    metric: `M ${magnitude.toFixed(1)}`,
    longitude,
    latitude,
  }
}

async function loadQuakes(): Promise<LiveSignal[]> {
  const urls = [
    "https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json",
    "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json",
  ]

  const results = await Promise.allSettled(
    urls.map((url) =>
      fetchJson<{
        Infogempa?: { gempa?: BmkgQuake | BmkgQuake[] }
      }>(url)
    )
  )

  const quakes: BmkgQuake[] = []
  for (const result of results) {
    if (result.status !== "fulfilled") continue
    const gempa = result.value.Infogempa?.gempa
    if (Array.isArray(gempa)) quakes.push(...gempa)
    else if (gempa) quakes.push(gempa)
  }

  if (quakes.length === 0) {
    const failure = results.find(
      (result): result is PromiseRejectedResult =>
        result.status === "rejected"
    )
    throw failure?.reason ?? new Error("BMKG tidak mengembalikan data gempa")
  }

  const seen = new Set<string>()
  const signals: LiveSignal[] = []
  for (const quake of quakes) {
    const signal = parseQuake(quake)
    if (!signal || seen.has(signal.id)) continue
    seen.add(signal.id)
    signals.push(signal)
  }
  return signals
}

/* ------------------------------- Open-Meteo ------------------------------ */

const STATIONS = [
  { id: "monas", name: "Monas", longitude: 106.8272, latitude: -6.1754 },
  {
    id: "soetta",
    name: "Soekarno-Hatta",
    longitude: 106.6559,
    latitude: -6.1256,
  },
  {
    id: "priok",
    name: "Tanjung Priok",
    longitude: 106.8822,
    latitude: -6.1045,
  },
  { id: "halim", name: "Halim", longitude: 106.885, latitude: -6.258 },
] as const

type OpenMeteoCurrent = {
  time?: string
  temperature_2m?: number
  relative_humidity_2m?: number
  apparent_temperature?: number
  precipitation?: number
  weather_code?: number
  wind_speed_10m?: number
  wind_direction_10m?: number
}

type AirQualityCurrent = {
  time?: string
  pm2_5?: number
  pm10?: number
  us_aqi?: number
}

function weatherLabel(code: number | undefined): string {
  if (code === undefined) return "Kondisi tidak tersedia"
  if (code === 0) return "Cerah"
  if (code <= 2) return "Cerah berawan"
  if (code === 3) return "Berawan"
  if (code === 45 || code === 48) return "Berkabut"
  if (code >= 51 && code <= 57) return "Gerimis"
  if (code >= 61 && code <= 67) return "Hujan"
  if (code >= 71 && code <= 77) return "Salju"
  if (code >= 80 && code <= 82) return "Hujan lokal"
  if (code >= 85 && code <= 86) return "Hujan salju"
  if (code >= 95) return "Badai petir"
  return "Berawan"
}

function weatherSeverity(
  code: number | undefined,
  windKmh: number,
  aqi: number | null
): LiveSeverity {
  const severities: LiveSeverity[] = ["low"]
  if (code !== undefined) {
    if (code >= 95 || code === 65 || code === 67 || code === 82) {
      severities.push("high")
    } else if (
      (code >= 51 && code <= 63) ||
      code === 80 ||
      code === 81 ||
      code === 45 ||
      code === 48
    ) {
      severities.push("medium")
    }
  }
  if (windKmh >= 40) severities.push("high")
  else if (windKmh >= 25) severities.push("medium")
  if (aqi !== null) {
    if (aqi >= 200) severities.push("critical")
    else if (aqi >= 150) severities.push("high")
    else if (aqi >= 100) severities.push("medium")
  }
  return severities.sort((a, b) => severityWeight[a] - severityWeight[b])[0]
}

async function loadStations(): Promise<LiveSignal[]> {
  const latitudes = STATIONS.map((station) => station.latitude).join(",")
  const longitudes = STATIONS.map((station) => station.longitude).join(",")
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}` +
    `&longitude=${longitudes}` +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m" +
    `&timezone=${encodeURIComponent(TIMEZONE)}`
  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitudes}` +
    `&longitude=${longitudes}` +
    "&current=pm2_5,pm10,us_aqi" +
    `&timezone=${encodeURIComponent(TIMEZONE)}`

  const [weatherResult, airResult] = await Promise.allSettled([
    fetchJson<Array<{ current?: OpenMeteoCurrent }>>(weatherUrl),
    fetchJson<Array<{ current?: AirQualityCurrent }>>(airUrl),
  ])

  if (weatherResult.status === "rejected" && airResult.status === "rejected") {
    throw weatherResult.reason
  }

  const weatherRows =
    weatherResult.status === "fulfilled" ? weatherResult.value : []
  const airRows =
    airResult.status === "fulfilled" ? airResult.value : []

  return STATIONS.map((station, index) => {
    const current = weatherRows[index]?.current
    const air = airRows[index]?.current
    const temperature = current?.temperature_2m
    const wind = current?.wind_speed_10m ?? 0
    const aqi = air?.us_aqi ?? null
    const code = current?.weather_code
    const label = weatherLabel(code)
    const occurredAt =
      current?.time ? toIso(`${current.time}:00+07:00`) : null
    const temperatureText =
      temperature === undefined ? "—" : `${Math.round(temperature)}°C`

    return {
      id: `cuaca-${station.id}`,
      category: "cuaca",
      sourceId: "open-meteo",
      source: "Open-Meteo",
      sourceUrl: "https://open-meteo.com/",
      title: `Cuaca ${station.name}`,
      detail:
        `${label}. Suhu terasa ${Math.round(current?.apparent_temperature ?? temperature ?? 0)}°C, ` +
        `kelembapan ${Math.round(current?.relative_humidity_2m ?? 0)}%, ` +
        `angin ${Math.round(wind)} km/j dari ${Math.round(current?.wind_direction_10m ?? 0)}°, ` +
        `hujan ${(current?.precipitation ?? 0).toFixed(1)} mm/jam.` +
        (aqi !== null
          ? ` PM2.5 ${(air?.pm2_5 ?? 0).toFixed(1)} µg/m³ (AQI ${Math.round(aqi)}).`
          : " Data kualitas udara tidak tersedia."),
      url: `https://open-meteo.com/en/docs#latitude=${station.latitude}&longitude=${station.longitude}`,
      occurredAt,
      severity: weatherSeverity(code, wind, aqi),
      metric:
        aqi !== null
          ? `${temperatureText} · AQI ${Math.round(aqi)}`
          : temperatureText,
      longitude: station.longitude,
      latitude: station.latitude,
    } satisfies LiveSignal
  })
}

/* ------------------------------ OpenSky ---------------------------------- */

type OpenSkyState = [
  string,
  string | null,
  string,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  boolean,
  number | null,
  number | null,
  number | null,
  number[] | null,
  number | null,
  string | null,
  boolean,
  number,
]

async function loadFlights(): Promise<LiveSignal[]> {
  const data = await fetchJson<{
    time?: number
    states?: OpenSkyState[] | null
  }>(
    "https://opensky-network.org/api/states/all?lamin=-11&lomin=95&lamax=6&lomax=141"
  )
  const states = data.states ?? []

  return states
    .filter((state) => {
      const [, callsign, , , , longitude, latitude, , onGround] = state
      return (
        !onGround &&
        longitude !== null &&
        latitude !== null &&
        longitude >= 95 &&
        longitude <= 141 &&
        latitude >= -11 &&
        latitude <= 6 &&
        Boolean(callsign?.trim())
      )
    })
    .sort((a, b) => (b[4] ?? 0) - (a[4] ?? 0))
    .slice(0, 50)
    .map((state) => {
      const [
        icao24,
        callsign,
        origin,
        ,
        lastContact,
        longitude,
        latitude,
        altitude,
        ,
        velocity,
        bearing,
        verticalRate,
      ] = state
      const speedKmh = Math.round((velocity ?? 0) * 3.6)
      const altitudeFt = Math.round((altitude ?? 0) * 3.28084)
      const flight = callsign?.trim() || icao24
      const occurredAt =
        lastContact !== null
          ? new Date(lastContact * 1000).toISOString()
          : null

      return {
        id: `flight-${icao24}`,
        category: "penerbangan",
        sourceId: "opensky",
        source: "OpenSky Network",
        sourceUrl: "https://opensky-network.org/",
        title: flight,
        detail:
          `${origin}. Ketinggian ${altitudeFt.toLocaleString("id-ID")} ft, ` +
          `kecepatan ${speedKmh.toLocaleString("id-ID")} km/jam, ` +
          `arah ${Math.round(bearing ?? 0)}°, ` +
          `vertikal ${Math.round(verticalRate ?? 0)} m/dtk. ` +
          `ICAO24 ${icao24}.`,
        url: `https://opensky-network.org/aircraft-profile?icao24=${icao24}`,
        occurredAt,
        severity: "low",
        metric: `FL${Math.round(altitudeFt / 100)} · ${speedKmh} km/j`,
        longitude: longitude ?? null,
        latitude: latitude ?? null,
        bearing: bearing ?? 0,
      } satisfies LiveSignal
    })
}

/* ------------------------------ Frankfurter ------------------------------ */

function formatRate(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value)
}

async function loadRates(): Promise<LiveSignal[]> {
  const pairs = [
    { code: "USD", label: "Dolar AS" },
    { code: "EUR", label: "Euro" },
    { code: "SGD", label: "Dolar Singapura" },
  ] as const

  const results = await Promise.allSettled(
    pairs.map((pair) =>
      fetchJson<{ date?: string; rates?: { IDR?: number } }>(
        `https://api.frankfurter.app/latest?from=${pair.code}&to=IDR`
      )
    )
  )

  const rates: Array<{ code: string; label: string; value: number; date: string }> =
    []
  for (let index = 0; index < results.length; index += 1) {
    const result = results[index]
    if (result.status !== "fulfilled") continue
    const value = result.value.rates?.IDR
    if (typeof value !== "number") continue
    rates.push({
      code: pairs[index].code,
      label: pairs[index].label,
      value,
      date: result.value.date ?? "",
    })
  }

  if (rates.length === 0) {
    throw new Error("Frankfurter tidak mengembalikan kurs IDR")
  }

  const date = rates[0]?.date || "—"
  const metric = rates
    .map((rate) => `${rate.code} ${formatRate(rate.value)}`)
    .join(" · ")

  return [
    {
      id: "kurs-idr",
      category: "pasar",
      sourceId: "frankfurter",
      source: "Frankfurter (ECB)",
      sourceUrl: "https://frankfurter.app/",
      title: "Kurs referensi terhadap rupiah",
      detail:
        rates
          .map(
            (rate) =>
              `1 ${rate.code} (${rate.label}) = Rp${formatRate(rate.value)}`
          )
          .join(". ") +
        `. Tanggal referensi ${date}. Kurs acuan harian, bukan kurs transaksi. ` +
        "Marker di Bank Indonesia hanya penanda pusat acuan, bukan lokasi perdagangan.",
      url: "https://frankfurter.app/",
      occurredAt: null,
      severity: "low",
      metric,
      longitude: 106.8128,
      latitude: -6.1819,
    },
  ]
}

/* -------------------------------- CISA KEV ------------------------------- */

type KevEntry = {
  cveID: string
  vendorProject: string
  product: string
  vulnerabilityName: string
  dateAdded: string
  shortDescription: string
  requiredAction: string
  knownRansomwareCampaignUse: string
  notes?: string
}

async function loadKev(): Promise<LiveSignal[]> {
  const data = await fetchJson<{ vulnerabilities?: KevEntry[] }>(
    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
  )
  const entries = [...(data.vulnerabilities ?? [])]
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded))
    .slice(0, 6)

  return entries.map((entry) => ({
    id: `kev-${entry.cveID}`,
    category: "siber",
    sourceId: "cisa-kev",
    source: "CISA KEV",
    sourceUrl:
      "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    title: `${entry.cveID} · ${entry.vendorProject} ${entry.product}`,
    detail:
      `${entry.vulnerabilityName}. ${entry.shortDescription} ` +
      `Tindakan: ${entry.requiredAction}`,
    url:
      entry.notes?.startsWith("http")
        ? entry.notes
        : `https://nvd.nist.gov/vuln/detail/${entry.cveID}`,
    occurredAt: toIso(`${entry.dateAdded}T00:00:00Z`),
    severity:
      entry.knownRansomwareCampaignUse === "Known" ? "high" : "medium",
    metric: `Ditambahkan ${entry.dateAdded}`,
    longitude: null,
    latitude: null,
  }))
}

/* ---------------------------------- RSS ---------------------------------- */

const REGIONS = [
  { keywords: ["jakarta", "jabodetabek"], region: "Jakarta", longitude: 106.8456, latitude: -6.2088 },
  { keywords: ["bogor"], region: "Bogor", longitude: 106.7972, latitude: -6.5971 },
  { keywords: ["depok"], region: "Depok", longitude: 106.8186, latitude: -6.4025 },
  { keywords: ["tangerang", "banten"], region: "Tangerang", longitude: 106.6319, latitude: -6.1781 },
  { keywords: ["bekasi"], region: "Bekasi", longitude: 106.9896, latitude: -6.2383 },
  { keywords: ["bandung", "jawa barat", "jabar"], region: "Bandung", longitude: 107.6191, latitude: -6.9175 },
  { keywords: ["semarang", "jawa tengah", "jateng"], region: "Semarang", longitude: 110.4229, latitude: -6.9932 },
  { keywords: ["yogyakarta", "jogja", "diy"], region: "Yogyakarta", longitude: 110.3695, latitude: -7.7956 },
  { keywords: ["surabaya", "jawa timur", "jatim"], region: "Surabaya", longitude: 112.7521, latitude: -7.2575 },
  { keywords: ["medan", "sumatera utara", "sumut"], region: "Medan", longitude: 98.6722, latitude: 3.5952 },
  { keywords: ["palembang", "sumatera selatan", "sumsel"], region: "Palembang", longitude: 104.7566, latitude: -2.9761 },
  { keywords: ["padang", "sumatera barat", "sumbar"], region: "Padang", longitude: 100.3543, latitude: -0.9471 },
  { keywords: ["batam", "kepri"], region: "Batam", longitude: 104.0305, latitude: 1.0456 },
  { keywords: ["pekanbaru", "riau"], region: "Pekanbaru", longitude: 101.4478, latitude: 0.5071 },
  { keywords: ["lampung"], region: "Bandar Lampung", longitude: 105.261, latitude: -5.4292 },
  { keywords: ["aceh", "banda aceh"], region: "Banda Aceh", longitude: 95.3238, latitude: 5.5483 },
  { keywords: ["makassar", "sulawesi selatan", "sulsel"], region: "Makassar", longitude: 119.4327, latitude: -5.1477 },
  { keywords: ["manado", "sulawesi utara", "sulut"], region: "Manado", longitude: 124.8421, latitude: 1.4748 },
  { keywords: ["palu", "sulawesi tengah", "sulteng"], region: "Palu", longitude: 119.8707, latitude: -0.8917 },
  { keywords: ["kendari", "sulawesi tenggara", "sultra"], region: "Kendari", longitude: 122.5137, latitude: -3.9985 },
  { keywords: ["balikpapan", "kalimantan timur", "kaltim"], region: "Balikpapan", longitude: 116.8529, latitude: -1.2379 },
  { keywords: ["samarinda"], region: "Samarinda", longitude: 117.1536, latitude: -0.5022 },
  { keywords: ["banjarmasin", "kalimantan selatan", "kalsel"], region: "Banjarmasin", longitude: 114.5901, latitude: -3.3186 },
  { keywords: ["pontianak", "kalimantan barat", "kalbar"], region: "Pontianak", longitude: 109.3425, latitude: -0.0263 },
  { keywords: ["ikn", "nusantara", "kalimantan"], region: "IKN Nusantara", longitude: 116.709, latitude: -0.974 },
  { keywords: ["bali", "denpasar"], region: "Denpasar", longitude: 115.2126, latitude: -8.6705 },
  { keywords: ["mataram", "lombok", "ntb"], region: "Mataram", longitude: 116.1167, latitude: -8.5833 },
  { keywords: ["kupang", "ntt"], region: "Kupang", longitude: 123.607, latitude: -10.1772 },
  { keywords: ["jayapura", "papua"], region: "Jayapura", longitude: 140.7181, latitude: -2.5337 },
  { keywords: ["timika"], region: "Timika", longitude: 136.887, latitude: -4.5468 },
  { keywords: ["sorong"], region: "Sorong", longitude: 131.2558, latitude: -0.8762 },
  { keywords: ["ambon", "maluku"], region: "Ambon", longitude: 128.1814, latitude: -3.6954 },
  { keywords: ["ternate", "maluku utara"], region: "Ternate", longitude: 127.3811, latitude: 0.7906 },
  { keywords: ["singapura", "singapore"], region: "Singapura", longitude: 103.8198, latitude: 1.3521 },
  { keywords: ["kuala lumpur", "malaysia"], region: "Kuala Lumpur", longitude: 101.6869, latitude: 3.139 },
  { keywords: ["tiongkok", "china", "beijing"], region: "Beijing", longitude: 116.4074, latitude: 39.9042 },
  { keywords: ["amerika", "washingto", "as "], region: "Washington", longitude: -77.0369, latitude: 38.9072 },
  { keywords: ["eropa", "brussels", "uni eropa"], region: "Brussels", longitude: 4.3517, latitude: 50.8503 },
  { keywords: ["jepang", "tokyo"], region: "Tokyo", longitude: 139.6917, latitude: 35.6895 },
  { keywords: ["australia", "sydney"], region: "Sydney", longitude: 151.2093, latitude: -33.8688 },
  { keywords: ["india", "new delhi"], region: "New Delhi", longitude: 77.209, latitude: 28.6139 },
  { keywords: ["arab saudi", "riyadh", "timur tengah"], region: "Riyadh", longitude: 46.6753, latitude: 24.7136 },
  { keywords: ["london", "inggris"], region: "London", longitude: -0.1276, latitude: 51.5072 },
  { keywords: ["jerman", "frankfurt", "berlin"], region: "Frankfurt", longitude: 8.6821, latitude: 50.1109 },
]

function detectRegion(title: string) {
  const lower = title.toLowerCase()
  return REGIONS.find((region) =>
    region.keywords.some((keyword) => lower.includes(keyword))
  )
}

function parseRss(
  xml: string,
  def: SourceDef,
  limit: number
): LiveSignal[] {
  const signals: LiveSignal[] = []
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/g
  let match: RegExpExecArray | null

  while ((match = itemRegex.exec(xml)) !== null && signals.length < limit) {
    const block = match[1]

    const rawTitle =
      block.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() ?? ""
    const rawLink =
      block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim() ??
      block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)?.[1]?.trim() ??
      ""
    const rawDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? ""
    const rawDescription =
      block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? ""

    const title = decodeXml(rawTitle)
    if (!title) continue

    const link = decodeXml(rawLink)
    const description = decodeXml(rawDescription).slice(0, 220)
    const occurredAt = toIso(rawDate)
    const region = detectRegion(title)
    const href = link.startsWith("http") ? link : def.url

    signals.push({
      id: `${def.id}-${occurredAt ?? title.slice(0, 24)}-${signals.length}`,
      category: "berita",
      sourceId: def.id,
      source: def.name,
      sourceUrl: def.url,
      title,
      detail:
        "Lokasi kota diperkirakan dari kata kunci judul. " +
        (description || "Ringkasan tidak disertakan oleh kanal RSS."),
      url: href,
      occurredAt,
      severity: "low",
      metric: region?.region ?? "Nasional",
      longitude: region?.longitude ?? null,
      latitude: region?.latitude ?? null,
    })
  }

  return signals
}

async function loadNews(def: SourceDef): Promise<LiveSignal[]> {
  const response = await fetchWithTimeout(def.url)
  const xml = await response.text()
  const signals = parseRss(xml, def, 6)
  if (signals.length === 0) {
    throw new Error("RSS tidak berisi item yang bisa dibaca")
  }
  return signals
}

/* ------------------------------ Connections ------------------------------ */

const AIRPORTS = [
  { code: "CGK", name: "Soekarno-Hatta", longitude: 106.6559, latitude: -6.1256 },
  { code: "HLP", name: "Halim Perdanakusuma", longitude: 106.885, latitude: -6.258 },
  { code: "SUB", name: "Juanda Surabaya", longitude: 112.787, latitude: -7.3798 },
  { code: "KNO", name: "Kualanamu", longitude: 98.8853, latitude: 3.6422 },
  { code: "DPS", name: "Ngurah Rai", longitude: 115.1672, latitude: -8.7482 },
  { code: "UPG", name: "Sultan Hasanuddin", longitude: 119.554, latitude: -5.0616 },
  { code: "BPN", name: "Sultan Aji Muhammad Sulaiman", longitude: 116.894, latitude: -1.2683 },
] as const

const CITIES = [
  { name: "Jakarta", longitude: 106.8456, latitude: -6.2088 },
  { name: "Bandung", longitude: 107.6191, latitude: -6.9175 },
  { name: "Surabaya", longitude: 112.7521, latitude: -7.2575 },
  { name: "Medan", longitude: 98.6722, latitude: 3.5952 },
  { name: "Padang", longitude: 100.3543, latitude: -0.9471 },
  { name: "Palembang", longitude: 104.7566, latitude: -2.9761 },
  { name: "Makassar", longitude: 119.4327, latitude: -5.1477 },
  { name: "Manado", longitude: 124.8421, latitude: 1.4748 },
  { name: "Balikpapan", longitude: 116.8529, latitude: -1.2379 },
  { name: "Denpasar", longitude: 115.2126, latitude: -8.6705 },
  { name: "Jayapura", longitude: 140.7181, latitude: -2.5337 },
  { name: "Ambon", longitude: 128.1814, latitude: -3.6954 },
  { name: "Banda Aceh", longitude: 95.3238, latitude: 5.5483 },
] as const

function buildConnections(signals: LiveSignal[]): LiveConnection[] {
  const connections: LiveConnection[] = []

  for (const signal of signals) {
    if (signal.longitude == null || signal.latitude == null) continue
    const point: [number, number] = [signal.longitude, signal.latitude]

    if (signal.category === "penerbangan") {
      const nearest = AIRPORTS.map((airport) => ({
        airport,
        km: haversineKm(point, [airport.longitude, airport.latitude]),
      })).sort((a, b) => a.km - b.km)[0]
      if (!nearest) continue
      connections.push({
        id: `hub-${signal.id}`,
        from: point,
        to: [nearest.airport.longitude, nearest.airport.latitude],
        label: `Hub terdekat ${nearest.airport.code} · ${Math.round(nearest.km)} km`,
        color: categoryColor.penerbangan,
        severity: "low",
      })
    }

    if (signal.category === "gempa") {
      const nearest = CITIES.map((city) => ({
        city,
        km: haversineKm(point, [city.longitude, city.latitude]),
      })).sort((a, b) => a.km - b.km)[0]
      if (!nearest) continue
      connections.push({
        id: `city-${signal.id}`,
        from: point,
        to: [nearest.city.longitude, nearest.city.latitude],
        label: `Terdekat ${nearest.city.name} · ${Math.round(nearest.km)} km`,
        color: categoryColor.gempa,
        severity: signal.severity,
      })
    }
  }

  return connections.slice(0, 80)
}

/* ------------------------------- Snapshot -------------------------------- */

async function loadSource(def: SourceDef) {
  return runSource(def, () => loadNews(def))
}

let snapshotCache: { at: number; snapshot: LiveSnapshot } | null = null
let snapshotInflight: Promise<LiveSnapshot> | null = null

export async function getLiveSnapshot(): Promise<LiveSnapshot> {
  if (snapshotCache && Date.now() - snapshotCache.at < 15_000) {
    return snapshotCache.snapshot
  }
  if (snapshotInflight) return snapshotInflight

  const promise = (async () => {
    const newsDefs = SOURCE_DEFS.filter((def) => def.category === "berita")

    const [
      quakes,
      stations,
      flights,
      rates,
      kev,
      ...newsGroups
    ] = await Promise.all([
      runSource(SOURCE_DEFS[0], loadQuakes),
      runSource(SOURCE_DEFS[1], loadStations),
      runSource(SOURCE_DEFS[2], loadFlights),
      runSource(SOURCE_DEFS[3], loadRates),
      runSource(SOURCE_DEFS[4], loadKev),
      ...newsDefs.map((def) => loadSource(def)),
    ])

    const signals = [
      ...quakes,
      ...stations,
      ...flights,
      ...rates,
      ...kev,
      ...newsGroups.flat(),
    ].sort((a, b) => {
      const risk = severityWeight[a.severity] - severityWeight[b.severity]
      if (risk !== 0) return risk
      return (
        new Date(b.occurredAt ?? 0).getTime() -
        new Date(a.occurredAt ?? 0).getTime()
      )
    })

    const sources: LiveSource[] = SOURCE_DEFS.map((def) => {
      const state = sourceState.get(def.id)
      return {
        id: def.id,
        name: def.name,
        url: def.url,
        category: def.category,
        note: def.note,
        ok: state?.ok ?? false,
        itemCount: state?.itemCount ?? 0,
        latencyMs: state?.latencyMs ?? null,
        lastSuccessAt: state?.lastSuccessAt ?? null,
        error: state?.error ?? null,
        ttlSeconds: def.ttl,
      }
    })

    const latencies = sources
      .map((source) => source.latencyMs)
      .filter((latency): latency is number => latency !== null)
      .sort((a, b) => a - b)
    const medianLatency =
      latencies.length === 0
        ? null
        : latencies[Math.floor(latencies.length / 2)]

    const incidentSignals = signals.filter(
      (signal) =>
        signal.category === "gempa" ||
        signal.category === "berita" ||
        signal.category === "siber"
    )
    const lastSignalAt = incidentSignals.reduce<string | null>(
      (latest, signal) => {
        if (!signal.occurredAt) return latest
        if (!latest) return signal.occurredAt
        return new Date(signal.occurredAt) > new Date(latest)
          ? signal.occurredAt
          : latest
      },
      null
    )

    const snapshot: LiveSnapshot = {
      generatedAt: new Date().toISOString(),
      timezone: TIMEZONE,
      summary: {
        signals: signals.length,
        critical: signals.filter(
          (signal) =>
            signal.severity === "critical" || signal.severity === "high"
        ).length,
        sourcesOnline: sources.filter((source) => source.ok).length,
        sourcesTotal: sources.length,
        medianLatencyMs: medianLatency,
        lastSignalAt,
        aircraft: flights.length,
        earthquakes: quakes.length,
        headlines: newsGroups.flat().length,
      },
      sources,
      signals,
      connections: buildConnections(signals),
    }

    snapshotCache = { at: Date.now(), snapshot }
    return snapshot
  })()

  snapshotInflight = promise
  try {
    return await promise
  } finally {
    snapshotInflight = null
  }
}

export function getLiveConfig() {
  return {
    timezone: TIMEZONE,
    sources: SOURCE_DEFS.map((def) => ({
      id: def.id,
      name: def.name,
      url: def.url,
      category: def.category,
      note: def.note,
      ttlSeconds: def.ttl,
    })),
  }
}
