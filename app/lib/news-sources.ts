import type { LiveSeverity, LiveSignal } from "~/lib/live-types"
import { detectNewsRegion } from "~/lib/news-geo"

export type NewsFeedDef = {
  id: string
  name: string
  url: string
  note: string
  ttl: number
}

export const NEWS_FEED_DEFS: NewsFeedDef[] = [
  {
    id: "antara-top",
    name: "Antara Top News",
    url: "https://www.antaranews.com/rss/top-news.xml",
    note: "Kanal RSS berita utama Antara",
    ttl: 300,
  },
  {
    id: "antara-ekonomi",
    name: "Antara Ekonomi",
    url: "https://www.antaranews.com/rss/ekonomi.xml",
    note: "Kanal RSS ekonomi Antara",
    ttl: 600,
  },
  {
    id: "antara-politik",
    name: "Antara Politik",
    url: "https://www.antaranews.com/rss/politik.xml",
    note: "Kanal RSS politik Antara",
    ttl: 600,
  },
  {
    id: "antara-hukum",
    name: "Antara Hukum",
    url: "https://www.antaranews.com/rss/hukum.xml",
    note: "Kanal RSS hukum & keamanan Antara",
    ttl: 600,
  },
  {
    id: "antara-dunia",
    name: "Antara Dunia",
    url: "https://www.antaranews.com/rss/dunia.xml",
    note: "Kanal RSS internasional Antara",
    ttl: 600,
  },
  {
    id: "cnbc-news",
    name: "CNBC News",
    url: "https://www.cnbcindonesia.com/news/rss",
    note: "Kanal RSS berita CNBC Indonesia",
    ttl: 300,
  },
  {
    id: "cnbc-market",
    name: "CNBC Market",
    url: "https://www.cnbcindonesia.com/market/rss",
    note: "Kanal RSS pasar CNBC Indonesia",
    ttl: 300,
  },
  {
    id: "cnbc-tech",
    name: "CNBC Tech",
    url: "https://www.cnbcindonesia.com/tech/rss",
    note: "Kanal RSS teknologi CNBC Indonesia",
    ttl: 600,
  },
  {
    id: "cnn-nasional",
    name: "CNN Nasional",
    url: "https://www.cnnindonesia.com/nasional/rss",
    note: "Kanal RSS nasional CNN Indonesia",
    ttl: 300,
  },
  {
    id: "cnn-ekonomi",
    name: "CNN Ekonomi",
    url: "https://www.cnnindonesia.com/ekonomi/rss",
    note: "Kanal RSS ekonomi CNN Indonesia",
    ttl: 600,
  },
  {
    id: "cnn-internasional",
    name: "CNN Internasional",
    url: "https://www.cnnindonesia.com/internasional/rss",
    note: "Kanal RSS internasional CNN Indonesia",
    ttl: 600,
  },
  {
    id: "tempo-nasional",
    name: "Tempo Nasional",
    url: "https://rss.tempo.co/nasional",
    note: "Kanal RSS nasional Tempo",
    ttl: 600,
  },
  {
    id: "tempo-bisnis",
    name: "Tempo Bisnis",
    url: "https://rss.tempo.co/bisnis",
    note: "Kanal RSS bisnis Tempo",
    ttl: 600,
  },
  {
    id: "katadata",
    name: "Katadata",
    url: "https://katadata.co.id/rss",
    note: "Kanal RSS ekonomi & industri Katadata",
    ttl: 600,
  },
  {
    id: "republika",
    name: "Republika",
    url: "https://www.republika.co.id/rss",
    note: "Kanal RSS Republika",
    ttl: 600,
  },
  {
    id: "okezone",
    name: "Okezone",
    url: "https://www.okezone.com/rss",
    note: "Kanal RSS Okezone",
    ttl: 600,
  },
  {
    id: "detik-finance",
    name: "Detik Finance",
    url: "https://finance.detik.com/rss",
    note: "Kanal RSS Detik Finance",
    ttl: 600,
  },
  {
    id: "kontan",
    name: "Kontan",
    url: "https://www.kontan.co.id/rss",
    note: "Kanal RSS Kontan",
    ttl: 600,
  },
  {
    id: "cnbc-entrepreneur",
    name: "CNBC Entrepreneur",
    url: "https://www.cnbcindonesia.com/entrepreneur/rss",
    note: "Kanal RSS CNBC Indonesia Entrepreneur & UMKM",
    ttl: 600,
  },
  {
    id: "cnbc-syariah",
    name: "CNBC Syariah",
    url: "https://www.cnbcindonesia.com/syariah/rss",
    note: "Kanal RSS CNBC Indonesia Ekonomi Syariah",
    ttl: 600,
  },
  {
    id: "bbc-business",
    name: "BBC Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    note: "Kanal RSS BBC News Business Internasional",
    ttl: 600,
  },
  {
    id: "cnbc-world",
    name: "CNBC World",
    url: "https://www.cnbc.com/id/100727362/device/rss/rss.html",
    note: "Kanal RSS CNBC Global Markets & Ekonomi",
    ttl: 600,
  },
  {
    id: "cnbc-investing",
    name: "CNBC Investing",
    url: "https://www.cnbc.com/id/15839069/device/rss/rss.html",
    note: "Kanal RSS CNBC Investing & Pasar Modal Global",
    ttl: 600,
  },
  {
    id: "yahoo-finance",
    name: "Yahoo Finance",
    url: "https://finance.yahoo.com/news/rssindex",
    note: "Kanal RSS Yahoo Finance Pasar & Saham Global",
    ttl: 600,
  },
  {
    id: "marketwatch",
    name: "MarketWatch",
    url: "https://feeds.content.dowjones.io/public/rss/mw_topstories",
    note: "Kanal RSS MarketWatch Berita Pasar Utama",
    ttl: 600,
  },
  {
    id: "aljazeera",
    name: "Al Jazeera",
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    note: "Kanal RSS Al Jazeera Berita & Geopolitik Global",
    ttl: 600,
  },
  {
    id: "bmkg-nowcast",
    name: "BMKG Nowcast",
    url: "https://www.bmkg.go.id/alerts/nowcast/id/rss.xml",
    note: "Peringatan dini cuaca resmi BMKG (.go.id)",
    ttl: 300,
  },
  {
    id: "infopublik-go",
    name: "InfoPublik RI",
    url: "https://infopublik.id/rss",
    note: "Portal berita resmi pemerintah Indonesia (Komdigi RI)",
    ttl: 600,
  },
  {
    id: "republika-ekonomi",
    name: "Republika Ekonomi",
    url: "https://www.republika.co.id/rss/ekonomi",
    note: "Kanal RSS Republika Ekonomi & Bisnis",
    ttl: 600,
  },
  {
    id: "okezone-economy",
    name: "Okezone Economy",
    url: "https://sindikasi.okezone.com/index.php/rss/11/RSS2.0",
    note: "Kanal RSS Okezone Ekonomi & Keuangan",
    ttl: 600,
  },
]

export function decodeXml(value: string) {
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

export function parseDate(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const SEVERITY_RULES: Array<{ severity: LiveSeverity; keywords: string[] }> = [
  {
    severity: "critical",
    keywords: [
      "tsunami",
      "darurat",
      "perang",
      "serangan",
      "bom",
      "korban jiwa",
      "meninggal dunia",
      "longsor",
      "banjir bandang",
      "letusan",
      "kudeta",
      "teroris",
    ],
  },
  {
    severity: "high",
    keywords: [
      "gempa",
      "banjir",
      "kebakaran",
      "evakuasi",
      "korban",
      "krisis",
      "resesi",
      "phk",
      "sanksi",
      "konflik",
      "demo",
      "mogok",
      "kecelakaan",
      "penembakan",
      "peringatan dini",
      "gelombang tinggi",
      "cuaca ekstrem",
      "inflasi",
      "penerbangan",
    ],
  },
  {
    severity: "medium",
    keywords: [
      "rupiah",
      "saham",
      "ihsg",
      "bank",
      "suku bunga",
      "pemerintah",
      "dpr",
      "kebijakan",
      "tarif",
      "pajak",
      "ekspor",
      "impor",
      "investasi",
      "apbn",
      "ekonomi",
      "bbm",
      "listrik",
    ],
  },
]

export function newsSeverity(text: string): LiveSeverity {
  const lower = text.toLowerCase()
  for (const rule of SEVERITY_RULES) {
    if (rule.keywords.some((keyword) => lower.includes(keyword))) {
      return rule.severity
    }
  }
  return "low"
}

export type ParsedNewsItem = {
  title: string
  link: string
  description: string
  occurredAt: string | null

  outlet?: string | null
}

export function parseNewsFeed(xml: string, limit = 8): ParsedNewsItem[] {
  const items: ParsedNewsItem[] = []
  const isAtom = !/<item\b/i.test(xml) && /<entry\b/i.test(xml)
  const blockRegex = isAtom
    ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/g
    : /<item\b[^>]*>([\s\S]*?)<\/item>/g
  let match: RegExpExecArray | null

  while ((match = blockRegex.exec(xml)) !== null && items.length < limit * 3) {
    const block = match[1]

    const rawTitle =
      block.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]?.trim() ?? ""
    let rawLink = ""
    if (isAtom) {
      rawLink =
        block.match(/<link[^>]*href=["']([^"']+)["']/)?.[1]?.trim() ?? ""
    } else {
      rawLink =
        block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim() ??
        block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)?.[1]?.trim() ??
        ""
    }
    const rawDate =
      block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ??
      block.match(/<published>([\s\S]*?)<\/published>/)?.[1] ??
      block.match(/<updated>([\s\S]*?)<\/updated>/)?.[1] ??
      ""
    const rawDescription =
      block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ??
      block.match(/<summary[^>]*>([\s\S]*?)<\/summary>/)?.[1] ??
      ""
    const outlet =
      block.match(/<News:Source>([\s\S]*?)<\/News:Source>/)?.[1] ??
      block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ??
      null

    const title = decodeXml(rawTitle)
    if (!title) continue

    let link = decodeXml(rawLink)
    if (link.includes("bing.com/news/apiclick")) {
      const target = link.match(/[?&]url=([^&]+)/)?.[1]
      if (target) {
        try {
          link = decodeURIComponent(target)
        } catch { }
      }
    }
    if (link.startsWith("//")) link = `https:${link}`

    const description = decodeXml(rawDescription)
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 260)
    items.push({
      title,
      link,
      description,
      occurredAt: parseDate(rawDate),
      outlet: outlet ? decodeXml(outlet) : null,
    })

    if (items.length >= limit) break
  }

  return items
}

/** Pisahkan akhiran " - Nama Media" khas Google News. */
export function splitOutletSuffix(
  title: string,
  outlet: string | null | undefined
): { title: string; outlet: string | null } {
  if (outlet) {
    const suffix = ` - ${outlet}`
    if (title.endsWith(suffix)) {
      const stripped = title.slice(0, -suffix.length).trim()
      if (stripped) return { title: stripped, outlet }
    }
    return { title, outlet }
  }
  const match = title.match(/^(.*\S)\s+-\s+([^-]{2,40})$/)
  if (!match) return { title, outlet: null }
  // Hanya percaya akhiran jika terlihat seperti nama media.
  const candidate = match[2].trim()
  if (!/[A-Za-z]/.test(candidate)) return { title, outlet: null }
  return { title: match[1].trim(), outlet: candidate }
}

export type NewsSignalInput = {
  idPrefix: string
  sourceId: string
  sourceName: string
  sourceUrl: string
  item: ParsedNewsItem
  fallbackOccurredAt?: string
  fallbackRegionName?: string
}

/** Ubah item berita menjadi LiveSignal siap peta (kategori "berita"). */
export function toNewsSignal(input: NewsSignalInput): LiveSignal {
  const { item } = input
  const { title, outlet } = splitOutletSuffix(item.title, item.outlet)
  // Deteksi lokasi hanya dari judul agar sebutan tempat insidental di
  // ringkasan (mis. "suku bunga China") tidak menarik berita ke kota lain.
  const SPORT_TITLE =
    /\b(liga|sepak ?bola|piala|skor|gol|arsenal|chelsea|manchester|liverpool|real madrid|barcelona|juventus|persija|persib|persebaya|timnas)\b/i
  let region = detectNewsRegion(title)
  let locationSource: "title" | "description" | "fallback" | undefined = region
    ? "title"
    : undefined
  if (
    region &&
    SPORT_TITLE.test(title) &&
    (region.kind === "country" || region.kind === "area")
  ) {
    region = undefined
    locationSource = undefined
  }
  // Jika judul belum menyebut lokasi, coba deteksi dari ringkasan berita.
  if (!region && item.description) {
    region = detectNewsRegion(item.description)
    if (region) locationSource = "description"
  }
  // Terakhir, berita tetap diberi koordinat otomatis agar semua tampil di peta.
  // Berita nasional diarahkan ke sekitar Jakarta dengan sebaran deterministik.
  const occurredAt = item.occurredAt ?? input.fallbackOccurredAt ?? null
  const severity = newsSeverity(`${title} ${item.description}`)
  const href = item.link.startsWith("http") ? item.link : input.sourceUrl
  const idSeed = `${item.link || title}-${occurredAt ?? ""}`
  let hash = 0
  for (let index = 0; index < idSeed.length; index += 1) {
    hash = (hash * 31 + idSeed.charCodeAt(index)) | 0
  }
  const hashNum = Math.abs(hash)
  let longitude = region?.longitude ?? null
  let latitude = region?.latitude ?? null
  let metric = region?.region ?? input.fallbackRegionName ?? "Nasional"
  let locationPrecision = region?.kind ?? ("city" as const)
  if (!region) {
    const angle = ((hashNum % 360) * Math.PI) / 180
    const spread = 0.07 + ((Math.floor(hashNum / 360) % 100) / 100) * 0.2
    longitude = 106.8456 + Math.cos(angle) * spread * 1.05
    latitude = -6.2088 + Math.sin(angle) * spread * 0.85
    metric = input.fallbackRegionName ?? "Nasional"
    locationPrecision = "area"
    locationSource = "fallback"
  }

  const locationNote = region
    ? locationSource === "description"
      ? ` Lokasi diperkirakan dari kata kunci ringkasan berita: ${region.region}.`
      : ` Lokasi diperkirakan dari kata kunci judul berita: ${region.region}.`
    : " Lokasi otomatis diperkirakan di sekitar Jakarta (cakupan nasional)."

  return {
    id: `${input.idPrefix}-${hashNum.toString(36)}`,
    category: "berita",
    sourceId: input.sourceId,
    source: outlet ?? input.sourceName,
    sourceUrl: input.sourceUrl,
    title,
    detail:
      (item.description || "Ringkasan tidak disertakan oleh kanal RSS.") +
      locationNote +
      (outlet ? ` Sumber: ${outlet}.` : ""),
    url: href,
    occurredAt,
    severity,
    metric,
    longitude,
    latitude,
    origin: "live",
    locationPrecision,
    locationSource,
  }
}
