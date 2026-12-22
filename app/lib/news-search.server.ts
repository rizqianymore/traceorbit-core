import {
  describeHttpError,
  fetchJson,
  fetchText,
  TtlCache,
} from "~/lib/http-client.server"
import { detectNewsRegion, extractPlaceCandidates } from "~/lib/news-geo"
import {
  newsSeverity,
  parseNewsFeed,
  splitOutletSuffix,
  toNewsSignal,
  type ParsedNewsItem,
} from "~/lib/news-sources"
import type { LiveSignal } from "~/lib/live-types"

export type NewsSearchProviderStatus = {
  id: string
  name: string
  ok: boolean
  itemCount: number
  latencyMs: number | null
  error: string | null
}

export type NewsSearchResult = {
  query: string
  searchedAt: string
  items: LiveSignal[]
  providers: NewsSearchProviderStatus[]
}

const searchCache = new TtlCache<NewsSearchResult>(5 * 60_000)
const geocodeCache = new TtlCache<{
  region: string
  longitude: number
  latitude: number
} | null>(24 * 60 * 60_000)

const NEWS_WORD_REGEX =
  /\b(berita|kabar|news|headline|headlines|liputan|isu|terbaru|terkini|update|perkembangan|viral|trending|apa yang terjadi|situasi terkini|zona|range|terdampak|dampak|overlay|pin|marker)\b/i
const EXPLICIT_SEARCH_REGEX =
  /\b(cari|carikan|telusuri|search|find|cek|pantau|tampilkan|tunjukkan|petakan|tandai|gambar|gambarkan|buatkan|bikinkan|di\s*peta|ke\s*peta|di\s*map|ke\s*map)\b/i
const WEATHER_REGEX = /\b(cuaca|suhu|hujan|angin|aqi|kualitas udara)\b/i

export function planNewsSearch(message: string): {
  search: boolean
  query: string
} {
  const trimmed = message.trim()
  if (!trimmed) return { search: false, query: "" }

  const hasNewsWord = NEWS_WORD_REGEX.test(trimmed)
  const hasExplicitSearch = EXPLICIT_SEARCH_REGEX.test(trimmed)
  const looksWeatherOnly = WEATHER_REGEX.test(trimmed) && !hasNewsWord

  if (!hasNewsWord && !hasExplicitSearch) return { search: false, query: "" }
  if (looksWeatherOnly) return { search: false, query: "" }

  let query = trimmed
    .replace(/[?!.,;:"'()]+/g, " ")
    .replace(
      /\b(tolong|mohon|bisa|bisakah|gak|ga|nggak|dong|ya|deh|sih|kah|coba|please|untuk|saya|aku|kami|kita|ingin|mau|pengen|tahu|lihat|tampilkan|tunjukkan|petakan|tandai|gambar|gambarkan|buat|buatkan|bikin|bikinkan|di\s*peta|ke\s*peta|pada\s*peta|di\s*map|ke\s*map|pada\s*map|di\s*petakan|ke\s*petakan|yang|dan|atau|ada|apa|saja|baru|baru-baru\s+ini|hari\s+ini|saat\s+ini|sekarang|terkait\s+dengan)\b/gi,
      " "
    )
    .replace(
      /\b(berita|kabar|news|headline|headlines|liputan|isu|informasi|info|terbaru|terkini|update|perkembangan|viral|trending|situasi|zona|range|area|terdampak|dampak|overlay|pin|marker|peta|map)\b/gi,
      " "
    )
    .replace(
      /\b(cari|carikan|telusuri|search|find|cek|pantau|tentang|mengenai|soal|terkait|seputar|perihal|bagaimana|gimana)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim()

  if (query.length < 3) query = "Indonesia"
  return { search: true, query: query.slice(0, 120) }
}

async function geocodePlace(place: string) {
  const key = place.toLowerCase()
  try {
    const result = await geocodeCache.get(key, async () => {
      const url =
        "https://geocoding-api.open-meteo.com/v1/search" +
        `?name=${encodeURIComponent(place)}&count=1&language=id&format=json`
      const data = await fetchJson<{
        results?: Array<{
          name: string
          admin1?: string
          country_code?: string
          latitude: number
          longitude: number
        }>
      }>(url, { timeoutMs: 6_000, attempts: 1 })
      const hit = data.results?.[0]
      if (!hit) return null
      // Utamakan hasil dalam Indonesia agar tidak salah tempat.
      if (hit.country_code && hit.country_code !== "ID") return null
      return {
        region: hit.admin1 ? `${hit.name}, ${hit.admin1}` : hit.name,
        longitude: hit.longitude,
        latitude: hit.latitude,
      }
    })
    if (!result) return null
    return {
      region: result.region,
      longitude: result.longitude,
      latitude: result.latitude,
    }
  } catch {
    return null
  }
}

async function loadGoogleNews(query: string): Promise<ParsedNewsItem[]> {
  const url =
    "https://news.google.com/rss/search" +
    `?q=${encodeURIComponent(query)}&hl=id&gl=ID&ceid=ID:id`
  const xml = await fetchText(url, {
    accept: "application/rss+xml, application/xml, text/xml, */*",
    timeoutMs: 10_000,
  })
  return parseNewsFeed(xml, 10)
}

async function loadBingNews(query: string): Promise<ParsedNewsItem[]> {
  const url =
    "https://www.bing.com/news/search" +
    `?q=${encodeURIComponent(query)}&format=RSS&setlang=id&cc=ID`
  const xml = await fetchText(url, {
    accept: "application/rss+xml, application/xml, text/xml, */*",
    timeoutMs: 10_000,
  })
  return parseNewsFeed(xml, 10)
}

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function interleave<T>(groups: T[][]): T[] {
  const result: T[] = []
  const max = Math.max(0, ...groups.map((group) => group.length))
  for (let index = 0; index < max; index += 1) {
    for (const group of groups) {
      if (index < group.length) result.push(group[index])
    }
  }
  return result
}

type SourcedNewsItem = {
  providerId: string
  providerName: string
  providerUrl: string
  item: ParsedNewsItem
}

function buildSearchSignals(
  groups: Array<{
    providerId: string
    providerName: string
    providerUrl: string
    items: ParsedNewsItem[]
  }>,
  queryRegion: ReturnType<typeof detectNewsRegion>
): {
  items: LiveSignal[]
  pending: Array<{ signal: LiveSignal; text: string }>
} {
  const seen = new Set<string>()
  const signals: LiveSignal[] = []
  const pending: Array<{ signal: LiveSignal; text: string }> = []

  const combined: SourcedNewsItem[] = interleave(
    groups.map((group) =>
      group.items.map((item) => ({
        providerId: group.providerId,
        providerName: group.providerName,
        providerUrl: group.providerUrl,
        item,
      }))
    )
  )

  for (const source of combined) {
    const raw = source.item
    const { title } = splitOutletSuffix(raw.title, raw.outlet)
    const dedupeKey = normalizeTitle(title)
    if (!dedupeKey || seen.has(dedupeKey)) continue
    seen.add(dedupeKey)

    const signal = toNewsSignal({
      idPrefix: source.providerId,
      sourceId: source.providerId,
      sourceName: source.providerName,
      sourceUrl: source.providerUrl,
      item: raw,
      fallbackOccurredAt: new Date().toISOString(),
      fallbackRegionName: queryRegion?.region,
    })
    signal.origin = "search"

    if (signal.longitude === null && queryRegion) {
      signal.longitude = queryRegion.longitude
      signal.latitude = queryRegion.latitude
      signal.metric = queryRegion.region
      signal.locationPrecision = "query"
      signal.locationSource = "query"
    }
    if (signal.longitude === null) {
      pending.push({ signal, text: `${title} ${raw.description}` })
    }
    signals.push(signal)
    if (signals.length >= 14) break
  }

  return { items: signals, pending }
}

async function attachFallbackLocations(
  pending: Array<{ signal: LiveSignal; text: string }>
) {
  if (pending.length === 0) return
  const candidateCache = new Map<
    string,
    { region: string; longitude: number; latitude: number } | null
  >()
  let lookups = 0

  for (const entry of pending) {
    for (const candidate of extractPlaceCandidates(entry.text)) {
      const key = candidate.toLowerCase()
      let resolved = candidateCache.get(key)
      if (resolved === undefined) {
        if (lookups >= 4) return
        lookups += 1
        resolved = await geocodePlace(candidate)
        candidateCache.set(key, resolved)
      }
      if (resolved) {
        entry.signal.longitude = resolved.longitude
        entry.signal.latitude = resolved.latitude
        entry.signal.metric = resolved.region
        entry.signal.locationPrecision = "city"
        entry.signal.locationSource = "geocode"
        break
      }
    }
  }
}

/**
 * Cari berita live dari beberapa penyedia (Google News RSS + Bing News RSS)
 * lalu tempatkan hasilnya di peta lewat deteksi wilayah / geocoding.
 */
export async function searchNews(rawQuery: string): Promise<NewsSearchResult> {
  const query = rawQuery.trim().slice(0, 120) || "Indonesia"
  return searchCache.get(query.toLowerCase(), async () => {
    const started = Date.now()
    const results = await Promise.allSettled([
      loadGoogleNews(query),
      loadBingNews(query),
    ])

    const providers: NewsSearchProviderStatus[] = [
      {
        id: "search-google-news",
        name: "Google News RSS",
        ok: results[0].status === "fulfilled",
        itemCount:
          results[0].status === "fulfilled" ? results[0].value.length : 0,
        latencyMs: null,
        error:
          results[0].status === "rejected"
            ? describeHttpError(results[0].reason)
            : null,
      },
      {
        id: "search-bing-news",
        name: "Bing News RSS",
        ok: results[1].status === "fulfilled",
        itemCount:
          results[1].status === "fulfilled" ? results[1].value.length : 0,
        latencyMs: null,
        error:
          results[1].status === "rejected"
            ? describeHttpError(results[1].reason)
            : null,
      },
    ]

    const groups = [
      {
        providerId: "search-google-news",
        providerName: "Google News",
        providerUrl: "https://news.google.com/",
        items: results[0].status === "fulfilled" ? results[0].value : [],
      },
      {
        providerId: "search-bing-news",
        providerName: "Bing News",
        providerUrl: "https://www.bing.com/news",
        items: results[1].status === "fulfilled" ? results[1].value : [],
      },
    ]

    const queryRegion = detectNewsRegion(query)
    const { items, pending } = buildSearchSignals(groups, queryRegion)
    await attachFallbackLocations(pending)

    // Semua berita otomatis mendapat koordinat. Jika wilayah belum terdeteksi,
    // pakai wilayah query; bila tetap tidak ada, sebar deterministik di sekitar
    // Jakarta sebagai estimasi cakupan nasional (ditandai jelas di detail).
    let fallbackIndex = 0
    for (const signal of items) {
      if (signal.longitude === null || signal.latitude === null) {
        if (queryRegion) {
          signal.longitude = queryRegion.longitude
          signal.latitude = queryRegion.latitude
          signal.metric = queryRegion.region
          signal.locationPrecision = "query"
          signal.locationSource = "query"
        } else {
          let hash = 0
          const seed = `${signal.id}-${signal.title}`
          for (let i = 0; i < seed.length; i += 1) {
            hash = (hash * 31 + seed.charCodeAt(i)) | 0
          }
          fallbackIndex += 1
          const hashNum = Math.abs(hash) + fallbackIndex * 17
          const angle = ((hashNum % 360) * Math.PI) / 180
          const spread = 0.07 + ((Math.floor(hashNum / 360) % 100) / 100) * 0.2
          signal.longitude = 106.8456 + Math.cos(angle) * spread * 1.05
          signal.latitude = -6.2088 + Math.sin(angle) * spread * 0.85
          signal.metric = "Nasional"
          signal.locationPrecision = "area"
          signal.locationSource = "fallback"
          if (!signal.detail.includes("sekitar Jakarta")) {
            signal.detail +=
              " Lokasi otomatis diperkirakan di sekitar Jakarta (cakupan nasional)."
          }
        }
      } else if (!signal.locationPrecision) {
        signal.locationPrecision =
          signal.locationSource === "geocode" ? "city" : "query"
      }
    }

    const elapsed = Date.now() - started
    for (const provider of providers) {
      if (provider.ok) provider.latencyMs = elapsed
    }

    return {
      query,
      searchedAt: new Date().toISOString(),
      items,
      providers,
    }
  })
}

/** Kata kunci berita yang sudah ada di snapshot (tanpa request tambahan). */
export function filterSnapshotNews(
  signals: LiveSignal[],
  query: string
): LiveSignal[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length >= 3)
  if (terms.length === 0) return []
  return signals
    .filter((signal) => signal.category === "berita")
    .filter((signal) => {
      const haystack =
        `${signal.title} ${signal.detail} ${signal.metric} ${signal.source}`.toLowerCase()
      return terms.some((term) => haystack.includes(term))
    })
    .slice(0, 6)
}

export { newsSeverity }
