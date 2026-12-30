export type MarketGroup =
  "indeks" | "saham" | "valas" | "obligasi" | "komoditas" | "kripto"

export type MarketQuote = {
  id: string
  symbol: string
  name: string
  group: MarketGroup
  value: number
  changePercent: number | null
  changeAbs: number | null
  currency: string | null
  exchange: string
  delaySeconds: number | null
  source: string
  sourceUrl: string
}

export type FxRate = {
  code: string
  name: string
  idrPerUnit: number
}

export type MacroIndicator = {
  id: string
  name: string
  value: number
  unit: string
  year: string
  decimals: number
}

export type CryptoAsset = {
  id: string
  symbol: string
  name: string
  usd: number
  idr: number
  change24h: number | null
}

export type PeerEconomy = {
  code: string
  name: string
  gdpGrowth: number | null
  gdpPerCapitaUsd: number | null
  inflation: number | null
  year: string | null
}

export type CryptoSection = {
  assets: CryptoAsset[]
  marketCapUsd: number | null
  volume24hUsd: number | null
  btcDominance: number | null
  ethDominance: number | null
  activeAssets: number | null
  fearGreed: {
    value: number
    label: string
    asOf: string | null
  } | null
}

export type EconomyNewsTopic =
  | "pasar"
  | "moneter"
  | "fiskal"
  | "dagang"
  | "energi"
  | "korporasi"
  | "global"
  | "umum"

export type EconomyNewsItem = {
  id: string
  title: string
  url: string
  source: string
  sourceId: string
  summary: string
  publishedAt: string | null
  topic: EconomyNewsTopic
  topicLabel: string
}

export type EconomySource = {
  id: string
  name: string
  url: string
  note: string
  ok: boolean
  itemCount: number
  latencyMs: number | null
  lastSuccessAt: string | null
  error: string | null
  ttlSeconds: number
}

export type EconomySnapshot = {
  generatedAt: string
  timezone: string
  summary: {
    quotes: number
    gainers: number
    losers: number
    sourcesOnline: number
    sourcesTotal: number
    medianLatencyMs: number | null
    lastSuccessAt: string | null
    news: number
    newsNewestAt: string | null
    newsSourcesOnline: number
    newsSourcesTotal: number
  }
  quotes: MarketQuote[]
  fx: FxRate[]
  fxDate: string | null
  macro: MacroIndicator[]
  peers: PeerEconomy[]
  crypto: CryptoSection | null
  news: EconomyNewsItem[]
  sources: EconomySource[]
}

export const marketGroupLabel: Record<MarketGroup, string> = {
  indeks: "Indeks",
  saham: "Saham IDX",
  valas: "Valas",
  obligasi: "Obligasi",
  komoditas: "Komoditas",
  kripto: "Kripto",
}

export const economyNewsTopicLabel: Record<EconomyNewsTopic, string> = {
  pasar: "Pasar",
  moneter: "Moneter",
  fiskal: "Fiskal",
  dagang: "Perdagangan",
  energi: "Energi",
  korporasi: "Korporasi",
  global: "Global",
  umum: "Umum",
}

export const marketGroupOrder: MarketGroup[] = [
  "indeks",
  "saham",
  "valas",
  "obligasi",
  "komoditas",
  "kripto",
]

const numberFormatCache = new Map<number, Intl.NumberFormat>()

function getNumberFormatter(maximumFractionDigits: number) {
  let formatter = numberFormatCache.get(maximumFractionDigits)
  if (!formatter) {
    formatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits })
    numberFormatCache.set(maximumFractionDigits, formatter)
  }
  return formatter
}

export function formatNumber(value: number, maximumFractionDigits = 2) {
  if (!Number.isFinite(value)) return "—"
  return getNumberFormatter(maximumFractionDigits).format(value)
}

export function formatPercent(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—"
  const sign = value > 0 ? "+" : ""
  return `${sign}${formatNumber(value, 2)}%`
}

export function formatCompact(value: number) {
  if (!Number.isFinite(value)) return "—"
  const abs = Math.abs(value)
  if (abs >= 1e12) return `${formatNumber(value / 1e12, 2)} T`
  if (abs >= 1e9) return `${formatNumber(value / 1e9, 2)} M`
  if (abs >= 1e6) return `${formatNumber(value / 1e6, 1)} jt`
  if (abs >= 1e3) return `${formatNumber(value / 1e3, 1)} rb`
  return formatNumber(value, 2)
}

export function formatRupiah(value: number, maximumFractionDigits = 0) {
  if (!Number.isFinite(value)) return "—"
  return `Rp${formatNumber(value, maximumFractionDigits)}`
}

export function quoteDelayLabel(delaySeconds: number | null) {
  if (delaySeconds === null) return "—"
  if (delaySeconds === 0) return "streaming"
  if (delaySeconds % 60 === 0) return `tertunda ${delaySeconds / 60} mnt`
  return `tertunda ${delaySeconds} dtk`
}
