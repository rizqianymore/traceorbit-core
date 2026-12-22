import type { EconomyNewsItem, EconomySnapshot } from "~/lib/economy-types"
import type { LiveSnapshot } from "~/lib/live-types"
import type {
  AgentEvidence,
  EvidenceConfidence,
  EvidenceFact,
  RupiahConsensus,
  TopicCluster,
} from "~/lib/evidence-types"

function toNumber(value: string) {
  return Number.parseFloat(value.replace(/[^\d]/g, ""))
}

function formatRate(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value)
}

function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "—"
  const sign = value > 0 ? "+" : ""
  return `${sign}${value.toFixed(2)}%`
}

function ageMinutes(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return null
  const time = new Date(iso).getTime()
  if (!Number.isFinite(time)) return null
  return Math.max(0, Math.round((now - time) / 60_000))
}

/** Ambil angka kurs rupiah dari judul/ringkasan berita ekonomi. */
function extractRupiahConsensus(
  news: EconomyNewsItem[]
): RupiahConsensus | null {
  const bySource = new Map<
    string,
    { values: number[]; lastAt: string | null; media: string }
  >()

  for (const item of news) {
    const text = `${item.title} ${item.summary}`
    if (!/\b(rupiah|dolar|dollar|usd|kurs)\b/i.test(text)) continue
    const matches = [...text.matchAll(/Rp\s?([\d][\d.,]{3,})/gi)]
    for (const match of matches) {
      const value = toNumber(match[1])
      // Kurs USD/IDR berada di kisaran ribuan belasan hingga belasan ribu.
      if (!Number.isFinite(value) || value < 8_000 || value > 30_000) continue
      const current = bySource.get(item.sourceId) ?? {
        values: [],
        lastAt: null,
        media: item.source,
      }
      current.values.push(value)
      if (
        item.publishedAt &&
        (!current.lastAt ||
          new Date(item.publishedAt).getTime() >
            new Date(current.lastAt).getTime())
      ) {
        current.lastAt = item.publishedAt
      }
      bySource.set(item.sourceId, current)
    }
  }

  if (bySource.size === 0) return null
  const entries = [...bySource.values()]
  // Satu nilai representatif per media, utamakan yang paling baru disebut.
  const values = entries
    .map((entry) => entry.values[entry.values.length - 1])
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b)
  if (values.length === 0) return null
  const median =
    values.length % 2 === 1
      ? values[(values.length - 1) / 2]
      : (values[values.length / 2 - 1] + values[values.length / 2]) / 2
  const latestAt =
    entries
      .map((entry) => entry.lastAt)
      .filter((value): value is string => Boolean(value))
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? null

  return {
    median,
    min: values[0],
    max: values[values.length - 1],
    mediaCount: values.length,
    media: entries.map((entry) => entry.media).slice(0, 8),
    itemCount: news.filter((item) =>
      /\b(rupiah|dolar|dollar|usd|kurs)\b/i.test(
        `${item.title} ${item.summary}`
      )
    ).length,
    latestAt,
  }
}

function buildTopicClusters(news: EconomyNewsItem[]): TopicCluster[] {
  const map = new Map<
    string,
    {
      topic: EconomyNewsItem["topic"]
      label: string
      media: Set<string>
      itemCount: number
      headline: string
      latestAt: string | null
    }
  >()

  for (const item of news) {
    const existing = map.get(item.topic) ?? {
      topic: item.topic,
      label: item.topicLabel,
      media: new Set<string>(),
      itemCount: 0,
      headline: item.title,
      latestAt: null,
    }
    existing.media.add(item.source)
    existing.itemCount += 1
    existing.headline = item.title
    if (
      item.publishedAt &&
      (!existing.latestAt ||
        new Date(item.publishedAt).getTime() >
          new Date(existing.latestAt).getTime())
    ) {
      existing.latestAt = item.publishedAt
    }
    map.set(item.topic, existing)
  }

  return [...map.values()]
    .map((entry) => ({
      topic: entry.topic,
      label: entry.label,
      mediaCount: entry.media.size,
      itemCount: entry.itemCount,
      media: [...entry.media].slice(0, 6),
      headline: entry.headline,
      latestAt: entry.latestAt,
    }))
    .sort((a, b) => b.mediaCount - a.mediaCount || b.itemCount - a.itemCount)
    .slice(0, 4)
}

export function buildAgentEvidence(input: {
  snapshot: LiveSnapshot
  economy: EconomySnapshot | null
  searchedNewsCount?: number
}): AgentEvidence {
  const { snapshot, economy } = input
  const now = Date.now()
  const liveOnline = snapshot.sources.filter((source) => source.ok).length
  const liveTotal = snapshot.sources.length
  const economyOnline =
    economy?.sources.filter((source) => source.ok).length ?? 0
  const economyTotal = economy?.sources.length ?? 0
  const newsOnline = economy?.summary.newsSourcesOnline ?? 0
  const newsTotal = economy?.summary.newsSourcesTotal ?? 0

  const rupiahConsensus = economy ? extractRupiahConsensus(economy.news) : null
  const topicClusters = economy ? buildTopicClusters(economy.news) : []

  const facts: EvidenceFact[] = []

  const todayCount = snapshot.signals.filter((signal) => {
    if (signal.category === "penerbangan" || !signal.occurredAt) return false
    const ageMs =
      new Date(snapshot.generatedAt).getTime() -
      new Date(signal.occurredAt).getTime()
    return ageMs >= 0 && ageMs <= 24 * 3_600_000
  }).length

  facts.push({
    label: "Sinyal live",
    value: `${snapshot.summary.signals} total · ${todayCount} dalam 24 jam`,
    source: `${liveOnline}/${liveTotal} sumber aktif`,
  })

  if (economy) {
    const ihsg = economy.quotes.find((quote) => quote.id === "IDX:COMPOSITE")
    const usdIdr = economy.quotes.find((quote) => quote.id === "FX_IDC:USDIDR")
    if (ihsg) {
      facts.push({
        label: "IHSG",
        value: `${formatRate(ihsg.value)} (${formatPercent(ihsg.changePercent)})`,
        source: `${ihsg.source}${ihsg.delaySeconds ? ` · tertunda ${Math.round(ihsg.delaySeconds / 60)} mnt` : ""}`,
      })
    }
    if (usdIdr) {
      facts.push({
        label: "USD/IDR live",
        value: `${formatRate(usdIdr.value)} (${formatPercent(usdIdr.changePercent)})`,
        source: `${usdIdr.source}${usdIdr.delaySeconds ? ` · tertunda ${Math.round(usdIdr.delaySeconds / 60)} mnt` : ""}`,
      })
    }
    const ecbUsd = economy.fx.find((rate) => rate.code === "USD")
    if (ecbUsd) {
      facts.push({
        label: "Kurs acuan ECB",
        value: `Rp${formatRate(ecbUsd.idrPerUnit)}/US$`,
        source: `Frankfurter${economy.fxDate ? ` · ${economy.fxDate}` : ""}`,
      })
    }
    if (rupiahConsensus) {
      const range =
        rupiahConsensus.median === rupiahConsensus.min &&
        rupiahConsensus.median === rupiahConsensus.max
          ? `Rp${formatRate(rupiahConsensus.median)}`
          : `Rp${formatRate(rupiahConsensus.min)}–${formatRate(rupiahConsensus.max)} (median Rp${formatRate(rupiahConsensus.median)})`
      facts.push({
        label: "Konsensus rupiah di berita",
        value: `${range} · ${rupiahConsensus.mediaCount} media`,
        source: rupiahConsensus.media.slice(0, 3).join(", "),
      })
    }
    facts.push({
      label: "Berita ekonomi",
      value: `${economy.news.length} item dari ${newsOnline}/${newsTotal} kanal`,
      source: economy.summary.newsNewestAt
        ? `terbaru ${new Date(economy.summary.newsNewestAt).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })} WIB`
        : "belum ada item terbaru",
    })
  }

  const warnings: string[] = []
  const liveRatio = liveTotal > 0 ? liveOnline / liveTotal : 0
  if (liveRatio < 0.85) {
    warnings.push(
      `Sebagian sumber live gagal (${liveOnline}/${liveTotal} aktif); kesimpulan bisa tidak lengkap.`
    )
  }
  if (economy) {
    const economyRatio = economyTotal > 0 ? economyOnline / economyTotal : 0
    if (economyRatio < 0.8) {
      warnings.push(
        `Sebagian sumber ekonomi gagal (${economyOnline}/${economyTotal} aktif).`
      )
    }
    if (newsTotal > 0 && newsOnline / newsTotal < 0.8) {
      warnings.push(
        `Sebagian kanal berita ekonomi gagal (${newsOnline}/${newsTotal} aktif).`
      )
    }
    if (economy.quotes.some((quote) => (quote.delaySeconds ?? 0) > 0)) {
      warnings.push(
        "Kuotasi pasar dapat tertunda 10–15 menit sesuai jam bursa; angka live dan berita bisa berbeda tipis."
      )
    }
    if (rupiahConsensus && rupiahConsensus.max - rupiahConsensus.min > 25) {
      warnings.push(
        "Selisih kurs rupiah antar media cukup lebar; gunakan rentang, bukan satu angka tunggal."
      )
    }
    const newestAge = ageMinutes(economy.summary.newsNewestAt, now)
    if (newestAge !== null && newestAge > 360) {
      warnings.push(
        `Berita ekonomi terbaru berumur sekitar ${Math.round(newestAge / 60)} jam.`
      )
    }
  } else {
    warnings.push("Snapshot ekonomi tidak tersedia saat jawaban dibuat.")
  }
  const snapshotAge = ageMinutes(snapshot.generatedAt, now)
  if (snapshotAge !== null && snapshotAge > 10) {
    warnings.push(
      `Snapshot live berumur ${snapshotAge} menit; periksa ulang sebelum mengambil keputusan.`
    )
  }
  if (input.searchedNewsCount && input.searchedNewsCount > 0) {
    facts.push({
      label: "Pencarian berita on-demand",
      value: `${input.searchedNewsCount} item`,
      source: "Google News + Bing News RSS",
    })
  }

  let score = Math.round(25 * liveRatio)

  if (economy) {
    const economyRatio = economyTotal > 0 ? economyOnline / economyTotal : 0
    score += Math.round(20 * economyRatio)
    const newsRatio = newsTotal > 0 ? newsOnline / newsTotal : 0
    score += Math.round(15 * newsRatio)
    const economyAge = ageMinutes(economy.generatedAt, now)
    if (economyAge !== null && economyAge <= 5) score += 10
    else if (economyAge !== null && economyAge <= 15) score += 6
    else score += 2
  }
  if (snapshotAge !== null && snapshotAge <= 5) score += 15
  else if (snapshotAge !== null && snapshotAge <= 15) score += 10
  else if (snapshotAge !== null && snapshotAge <= 60) score += 5

  if (rupiahConsensus && rupiahConsensus.mediaCount >= 3) score += 10
  else if (rupiahConsensus && rupiahConsensus.mediaCount >= 2) score += 7
  if ((economy?.news.length ?? 0) >= 20) score += 5
  score = Math.max(0, Math.min(100, score))

  let confidence: EvidenceConfidence
  if (score >= 80) {
    confidence = {
      level: "tinggi",
      score,
      label: "Terverifikasi",
      summary:
        "Data live, ekonomi, dan berita saling melengkapi dengan banyak sumber aktif.",
    }
  } else if (score >= 60) {
    confidence = {
      level: "sedang",
      score,
      label: "Cukup kuat",
      summary:
        "Data utama tersedia, tetapi sebagian sumber/seksi perlu dicek ulang.",
    }
  } else {
    confidence = {
      level: "rendah",
      score,
      label: "Data terbatas",
      summary:
        "Sebagian data live gagal atau belum segar; jangan jadikan dasar keputusan tunggal.",
    }
  }

  return {
    confidence,
    snapshotAt: snapshot.generatedAt,
    economyAt: economy?.generatedAt ?? null,
    sources: {
      liveOnline,
      liveTotal,
      economyOnline,
      economyTotal,
      newsOnline,
      newsTotal,
    },
    facts,
    rupiahConsensus,
    topicClusters,
    warnings,
  }
}
