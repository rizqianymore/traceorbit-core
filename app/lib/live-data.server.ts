import type {
  LiveCategory,
  LiveConnection,
  LiveSeverity,
  LiveSignal,
  LiveSnapshot,
  LiveSource,
} from "~/lib/live-types"
import { fetchAdsbLolAircraft } from "~/lib/adsb-lol.server"
import { categoryColor, severityWeight } from "~/lib/live-types"
import {
  describeHttpError,
  fetchJson,
  httpGet,
  setHostMinInterval,
} from "~/lib/http-client.server"
import {
  decodeXml,
  NEWS_FEED_DEFS,
  parseDate,
  parseNewsFeed,
  toNewsSignal,
} from "~/lib/news-sources"

const TIMEZONE = "Asia/Jakarta"

// API berkuota ketat: beri jarak antar-request per host.
setHostMinInterval("opensky-network.org", 1_000)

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
    id: "gdacs-id",
    name: "GDACS Indonesia",
    url: "https://www.gdacs.org/xml/rss.xml",
    category: "berita" as LiveCategory,
    note: "Peringatan bencana GDACS untuk Indonesia (feed publik yang dipakai ShadowBroker)",
    ttl: 600,
  },
  ...NEWS_FEED_DEFS.map((def) => ({
    ...def,
    category: "berita" as LiveCategory,
  })),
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

function haversineKm(from: [number, number], to: [number, number]): number {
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
        error: describeHttpError(error),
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
      (result): result is PromiseRejectedResult => result.status === "rejected"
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
  { id: "bogor", name: "Kota Bogor", longitude: 106.7972, latitude: -6.5944 },
  { id: "bandung", name: "Bandung", longitude: 107.6191, latitude: -6.9175 },
  { id: "semarang", name: "Semarang", longitude: 110.4203, latitude: -6.9932 },
  {
    id: "yogyakarta",
    name: "Yogyakarta",
    longitude: 110.3695,
    latitude: -7.7956,
  },
  { id: "surabaya", name: "Surabaya", longitude: 112.7521, latitude: -7.2575 },
  { id: "medan", name: "Medan", longitude: 98.6722, latitude: 3.5952 },
  { id: "makassar", name: "Makassar", longitude: 119.4327, latitude: -5.1477 },
  {
    id: "balikpapan",
    name: "Balikpapan (IKN)",
    longitude: 116.8529,
    latitude: -1.2379,
  },
  { id: "jayapura", name: "Jayapura", longitude: 140.7181, latitude: -2.5337 },
  { id: "denpasar", name: "Denpasar", longitude: 115.2126, latitude: -8.6705 },
  { id: "palembang", name: "Palembang", longitude: 104.7458, latitude: -2.9761 },
  { id: "manado", name: "Manado", longitude: 124.8421, latitude: 1.4748 },
  { id: "banjarmasin", name: "Banjarmasin", longitude: 114.5908, latitude: -3.3194 },
  { id: "pontianak", name: "Pontianak", longitude: 109.3425, latitude: -0.0263 },
  { id: "ambon", name: "Ambon", longitude: 128.1814, latitude: -3.6954 },
  { id: "lampung", name: "Bandar Lampung", longitude: 105.2666, latitude: -5.3971 },
  { id: "pekanbaru", name: "Pekanbaru", longitude: 101.4478, latitude: 0.5071 },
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
  const airRows = airResult.status === "fulfilled" ? airResult.value : []

  return STATIONS.map((station, index) => {
    const current = weatherRows[index]?.current
    const air = airRows[index]?.current
    const temperature = current?.temperature_2m
    const wind = current?.wind_speed_10m ?? 0
    const aqi = air?.us_aqi ?? null
    const code = current?.weather_code
    const label = weatherLabel(code)
    const occurredAt = current?.time ? toIso(`${current.time}:00+07:00`) : null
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
  try {
    const data = await fetchJson<{
      time?: number
      states?: OpenSkyState[] | null
    }>(
      "https://opensky-network.org/api/states/all?lamin=-11&lomin=95&lamax=6&lomax=141"
    )
    const states = data.states ?? []
    const parsed = states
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
      .slice(0, 100)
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
          lastContact !== null ? new Date(lastContact * 1000).toISOString() : null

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
    if (parsed.length > 0) return parsed
  } catch {
    // Fallback otomatis ke ADSB.lol jika OpenSky gagal / rate-limit
  }

  const { aircraft, now } = await fetchAdsbLolAircraft(
    [
      [-6.2, 106.8],
      [-7.3, 112.7],
      [-8.7, 115.2],
      [-5.1, 119.4],
      [3.6, 98.7],
      [-1.2, 116.8],
      [-2.5, 140.7],
    ],
    250
  )
  const occurredAt = now
    ? new Date(now * 1000).toISOString()
    : new Date().toISOString()

  return aircraft
    .filter(
      (ac) =>
        typeof ac.lat === "number" &&
        typeof ac.lon === "number" &&
        ac.lon >= 94 &&
        ac.lon <= 142 &&
        ac.lat >= -12 &&
        ac.lat <= 7
    )
    .slice(0, 100)
    .map((ac) => {
      const hex = (ac.hex ?? "").toLowerCase()
      const label = (ac.flight ?? "").trim() || hex.toUpperCase() || "AC"
      const altFt = typeof ac.alt_baro === "number" ? Math.round(ac.alt_baro) : 0
      const fl = Math.max(0, Math.round(altFt / 100))
      const speedKmh = Math.round((ac.gs ?? 0) * 1.852)
      const heading = Math.round(ac.track ?? 0)
      return {
        id: `adsb-${hex || label}`,
        category: "penerbangan",
        sourceId: "opensky",
        source: "ADSB.lol",
        sourceUrl: "https://adsb.lol/",
        title: label,
        detail: `Tipe ${ac.t ?? "-"}, registrasi ${ac.r ?? "-"}. Ketinggian ${altFt.toLocaleString("id-ID")} ft, kecepatan ${speedKmh.toLocaleString("id-ID")} km/jam, arah ${heading}°. HEX ${hex}.`,
        url: hex
          ? `https://globe.adsbexchange.com/?icao=${hex}`
          : "https://adsb.lol/",
        occurredAt,
        severity: "low",
        metric: `FL${fl} · ${speedKmh} km/j`,
        longitude: ac.lon as number,
        latitude: ac.lat as number,
        bearing: heading,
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
    { code: "USD", label: "Dolar AS", lng: 106.8128, lat: -6.1819 },
    { code: "EUR", label: "Euro", lng: 106.8097, lat: -6.225 },
    { code: "SGD", label: "Dolar Singapura", lng: 106.8266, lat: -6.2297 },
    { code: "JPY", label: "Yen Jepang", lng: 106.823, lat: -6.193 },
    { code: "GBP", label: "Poundsterling", lng: 106.809, lat: -6.215 },
    { code: "CNY", label: "Yuan Tiongkok", lng: 106.8169, lat: -6.1467 },
    { code: "AUD", label: "Dolar Australia", lng: 106.835, lat: -6.2088 },
    { code: "CHF", label: "Franc Swiss", lng: 106.845, lat: -6.175 },
    { code: "CAD", label: "Dolar Kanada", lng: 106.79, lat: -6.205 },
    { code: "HKD", label: "Dolar Hong Kong", lng: 106.86, lat: -6.22 },
    { code: "KRW", label: "Won Korea", lng: 106.805, lat: -6.245 },
    { code: "MYR", label: "Ringgit Malaysia", lng: 106.83, lat: -6.16 },
    { code: "THB", label: "Baht Thailand", lng: 106.87, lat: -6.19 },
    { code: "NZD", label: "Dolar Selandia Baru", lng: 106.78, lat: -6.17 },
  ] as const

  const results = await Promise.allSettled(
    pairs.map((pair) =>
      fetchJson<{ date?: string; rates?: { IDR?: number } }>(
        `https://api.frankfurter.app/latest?from=${pair.code}&to=IDR`
      )
    )
  )

  const signals: LiveSignal[] = []
  for (let index = 0; index < results.length; index += 1) {
    const result = results[index]
    if (result.status !== "fulfilled") continue
    const value = result.value.rates?.IDR
    if (typeof value !== "number") continue
    const pair = pairs[index]
    const date = result.value.date ?? "—"
    signals.push({
      id: `kurs-${pair.code.toLowerCase()}-idr`,
      category: "pasar",
      sourceId: "frankfurter",
      source: "Frankfurter (ECB)",
      sourceUrl: "https://frankfurter.app/",
      title: `${pair.code}/IDR — ${pair.label}`,
      detail: `1 ${pair.code} (${pair.label}) = Rp${formatRate(value)}. Tanggal referensi ${date}. Kurs acuan harian ECB, bukan kurs transaksi.`,
      url: "https://frankfurter.app/",
      occurredAt: null,
      severity: "low",
      metric: `Rp${formatRate(value)}`,
      longitude: pair.lng,
      latitude: pair.lat,
    })
  }

  if (signals.length === 0) {
    throw new Error("Frankfurter tidak mengembalikan kurs IDR")
  }

  return signals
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
    .slice(0, 15)

  return entries.map((entry) => ({
    id: `kev-${entry.cveID}`,
    category: "siber",
    sourceId: "cisa-kev",
    source: "CISA KEV",
    sourceUrl: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    title: `${entry.cveID} · ${entry.vendorProject} ${entry.product}`,
    detail:
      `${entry.vulnerabilityName}. ${entry.shortDescription} ` +
      `Tindakan: ${entry.requiredAction}`,
    url: entry.notes?.startsWith("http")
      ? entry.notes
      : `https://nvd.nist.gov/vuln/detail/${entry.cveID}`,
    occurredAt: toIso(`${entry.dateAdded}T00:00:00Z`),
    severity: entry.knownRansomwareCampaignUse === "Known" ? "high" : "medium",
    metric: `Ditambahkan ${entry.dateAdded}`,
    longitude: null,
    latitude: null,
  }))
}

/* --------------------------------- GDACS --------------------------------- */

const GDACS_EVENT_LABEL: Record<string, string> = {
  EQ: "Gempa",
  FL: "Banjir",
  DR: "Kekeringan",
  TC: "Siklon tropis",
  VO: "Letusan gunung",
  WF: "Kebakaran hutan",
  TS: "Tsunami",
}

function gdacsTag(block: string, tag: string) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))
  return match ? decodeXml(match[1]) : ""
}

function hashId(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) | 0
  }
  return Math.abs(hash).toString(36)
}

/**
 * Ambil peringatan bencana GDACS yang menyebut Indonesia dan punya koordinat
 * presisi dari feed (bukan hasil tebakan geocoding). Gempa dilewati karena
 * BMKG sudah menjadi sumber utama gempa Indonesia.
 */
function parseGdacsIndonesia(xml: string, limit = 6): LiveSignal[] {
  const blocks = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/g) ?? []
  const signals: LiveSignal[] = []
  for (const block of blocks) {
    const title = gdacsTag(block, "title")
    if (!title || !/indonesia/i.test(title)) continue
    // Pastikan kode negara memang Indonesia (mis. item "Ecuador, Indonesia"
    // dengan iso3 ECU bukan kejadian Indonesia).
    const iso3 = gdacsTag(block, "gdacs:iso3").toUpperCase()
    if (iso3 && iso3 !== "IDN") continue
    const eventType = gdacsTag(block, "gdacs:eventtype")
    if (eventType === "EQ") continue
    const [rawLat, rawLon] = gdacsTag(block, "georss:point")
      .split(/\s+/)
      .map((value) => Number.parseFloat(value))
    if (
      !Number.isFinite(rawLat) ||
      !Number.isFinite(rawLon) ||
      rawLon < 94 ||
      rawLon > 142 ||
      rawLat < -12 ||
      rawLat > 7
    ) {
      continue
    }
    const alert = gdacsTag(block, "gdacs:alertlevel").toLowerCase()
    const severity: LiveSeverity =
      alert === "red" ? "critical" : alert === "orange" ? "high" : "medium"
    const alertLabel =
      alert === "red" ? "Merah" : alert === "orange" ? "Oranye" : "Hijau"
    const eventLabel = GDACS_EVENT_LABEL[eventType] ?? "Bencana"
    const occurredAt =
      parseDate(gdacsTag(block, "gdacs:fromdate")) ??
      parseDate(gdacsTag(block, "pubDate"))
    const link = gdacsTag(block, "link")
    const description = gdacsTag(block, "description")
    signals.push({
      id: `gdacs-id-${hashId(gdacsTag(block, "guid") || title)}`,
      category: "berita",
      sourceId: "gdacs-id",
      source: "GDACS",
      sourceUrl: "https://www.gdacs.org/",
      title,
      detail:
        (description || "Peringatan bencana GDACS.") +
        ` Tingkat peringatan: ${alertLabel}. Koordinat berasal dari feed GDACS.`,
      url: link.startsWith("http") ? link : "https://www.gdacs.org/",
      occurredAt,
      severity,
      metric: `${eventLabel} · Peringatan ${alertLabel}`,
      longitude: rawLon,
      latitude: rawLat,
      origin: "live",
      locationPrecision: "city",
      locationSource: "gdacs",
    })
    if (signals.length >= limit) break
  }
  return signals
}

async function loadGdacs(): Promise<LiveSignal[]> {
  const response = await httpGet("https://www.gdacs.org/xml/rss.xml", {
    accept: "application/rss+xml, application/xml, text/xml, */*",
    timeoutMs: 15_000,
  })
  const xml = await response.text()
  const signals = parseGdacsIndonesia(xml)
  if (signals.length === 0) {
    throw new Error("GDACS tidak memuat peringatan Indonesia yang bisa dibaca")
  }
  return signals
}

/* ---------------------------------- RSS ---------------------------------- */

async function loadNews(def: SourceDef): Promise<LiveSignal[]> {
  const response = await httpGet(def.url, {
    accept: "application/rss+xml, application/xml, text/xml, */*",
  })
  const xml = await response.text()
  const items = parseNewsFeed(xml, 5)
  if (items.length === 0) {
    throw new Error("RSS tidak berisi item yang bisa dibaca")
  }
  return items.map((item) =>
    toNewsSignal({
      idPrefix: def.id,
      sourceId: def.id,
      sourceName: def.name,
      sourceUrl: def.url,
      item,
    })
  )
}

/* ------------------------------ Connections ------------------------------ */

const AIRPORTS = [
  {
    code: "CGK",
    name: "Soekarno-Hatta",
    longitude: 106.6559,
    latitude: -6.1256,
  },
  {
    code: "HLP",
    name: "Halim Perdanakusuma",
    longitude: 106.885,
    latitude: -6.258,
  },
  {
    code: "SUB",
    name: "Juanda Surabaya",
    longitude: 112.787,
    latitude: -7.3798,
  },
  { code: "KNO", name: "Kualanamu", longitude: 98.8853, latitude: 3.6422 },
  { code: "DPS", name: "Ngurah Rai", longitude: 115.1672, latitude: -8.7482 },
  {
    code: "UPG",
    name: "Sultan Hasanuddin",
    longitude: 119.554,
    latitude: -5.0616,
  },
  {
    code: "BPN",
    name: "Sultan Aji Muhammad Sulaiman",
    longitude: 116.894,
    latitude: -1.2683,
  },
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
      if (!nearest || nearest.km > 350) continue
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
      if (!nearest || nearest.km > 350) continue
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

  return connections.slice(0, 150)
}

/* ------------------------------- Snapshot -------------------------------- */

async function loadSource(def: SourceDef) {
  if (def.id === "gdacs-id") return runSource(def, loadGdacs)
  return runSource(def, () => loadNews(def))
}

const snapshotCaches = new Map<string, { at: number; snapshot: LiveSnapshot }>()
const snapshotInflight = new Map<string, Promise<LiveSnapshot>>()

/**
 * Snapshot live. Berita bersifat opsional dan lazy: hanya feed berita
 * (RSS + GDACS) yang diambil/dirender saat layer berita dibuka.
 */
export async function getLiveSnapshot(
  options: { includeNews?: boolean } = {}
): Promise<LiveSnapshot> {
  const includeNews = options.includeNews ?? false
  const cacheKey = includeNews ? "all" : "core"
  const cached = snapshotCaches.get(cacheKey)
  if (cached && Date.now() - cached.at < 15_000) {
    return cached.snapshot
  }
  const running = snapshotInflight.get(cacheKey)
  if (running) return running

  const promise = (async () => {
    const activeDefs = includeNews
      ? SOURCE_DEFS
      : SOURCE_DEFS.filter((def) => def.category !== "berita")
    const newsDefs = includeNews
      ? SOURCE_DEFS.filter((def) => def.category === "berita")
      : []

    const [quakes, stations, flights, rates, kev, ...newsGroups] =
      await Promise.all([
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

    const sources: LiveSource[] = activeDefs.map((def) => {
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
        critical: signals.filter((signal) => signal.severity === "critical")
          .length,
        high: signals.filter((signal) => signal.severity === "high").length,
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

    snapshotCaches.set(cacheKey, { at: Date.now(), snapshot })
    return snapshot
  })()

  snapshotInflight.set(cacheKey, promise)
  try {
    return await promise
  } finally {
    snapshotInflight.delete(cacheKey)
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
