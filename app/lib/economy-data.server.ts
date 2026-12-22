import type {
  CryptoAsset,
  CryptoSection,
  EconomyNewsItem,
  EconomyNewsTopic,
  EconomySnapshot,
  EconomySource,
  FxRate,
  MacroIndicator,
  MarketGroup,
  PeerEconomy,
  MarketQuote,
} from "~/lib/economy-types"
import { economyNewsTopicLabel } from "~/lib/economy-types"
import { parseNewsFeed, splitOutletSuffix } from "~/lib/news-sources"

const USER_AGENT =
  "TraceOrbit/1.0 (live economic dashboard; +https://traceorbit.id)"
const TIMEZONE = "Asia/Jakarta"

type SourceDef = {
  id: string
  name: string
  url: string
  note: string
  ttl: number
}

type NewsSourceDef = SourceDef & { defaultTopic?: EconomyNewsTopic }

const CORE_SOURCE_DEFS: SourceDef[] = [
  {
    id: "tradingview",
    name: "TradingView Scanner",
    url: "https://www.tradingview.com/markets/",
    note: "Indeks, saham IDX, valas, obligasi, komoditas, kripto",
    ttl: 60,
  },
  {
    id: "frankfurter",
    name: "Frankfurter / ECB",
    url: "https://frankfurter.app/",
    note: "Kurs referensi harian bank sentral Eropa",
    ttl: 3600,
  },
  {
    id: "world-bank",
    name: "World Bank Open Data",
    url: "https://data.worldbank.org/country/indonesia",
    note: "Indikator makro tahunan Indonesia",
    ttl: 21600,
  },
  {
    id: "world-bank-peers",
    name: "World Bank — Pembanding ASEAN",
    url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG?locations=ID-MY-SG-TH-VN-PH",
    note: "Pertumbuhan PDB, PDB per kapita, dan inflasi negara ASEAN",
    ttl: 21600,
  },
  {
    id: "coingecko",
    name: "CoinGecko",
    url: "https://www.coingecko.com/",
    note: "Harga kripto dan kapitalisasi pasar global",
    ttl: 120,
  },
  {
    id: "alternative-me",
    name: "Alternative.me",
    url: "https://alternative.me/crypto/fear-and-greed-index/",
    note: "Indeks sentimen kripto Fear & Greed",
    ttl: 600,
  },
]

const NEWS_SOURCE_DEFS: NewsSourceDef[] = [
  {
    id: "news-antara-ekonomi",
    name: "Antara Ekonomi",
    url: "https://www.antaranews.com/rss/ekonomi.xml",
    note: "RSS ekonomi Antara (gratis)",
    ttl: 240,
  },
  {
    id: "news-cnbc-market",
    name: "CNBC Indonesia Market",
    url: "https://www.cnbcindonesia.com/market/rss",
    note: "RSS pasar & ekonomi CNBC Indonesia (gratis)",
    ttl: 180,
  },
  {
    id: "news-cnn-ekonomi",
    name: "CNN Indonesia Ekonomi",
    url: "https://www.cnnindonesia.com/ekonomi/rss",
    note: "RSS ekonomi CNN Indonesia (gratis)",
    ttl: 240,
  },
  {
    id: "news-tempo-bisnis",
    name: "Tempo Bisnis",
    url: "https://rss.tempo.co/bisnis",
    note: "RSS bisnis Tempo (gratis)",
    ttl: 300,
  },
  {
    id: "news-katadata",
    name: "Katadata",
    url: "https://katadata.co.id/rss",
    note: "RSS ekonomi & industri Katadata (gratis)",
    ttl: 300,
  },
  {
    id: "news-kontan-investasi",
    name: "Kontan Investasi",
    url: "https://investasi.kontan.co.id/rss",
    note: "RSS pasar & investasi Kontan (gratis)",
    ttl: 240,
  },
  {
    id: "news-detik-finance",
    name: "Detik Finance",
    url: "https://finance.detik.com/rss",
    note: "RSS ekonomi & keuangan Detik (gratis)",
    ttl: 180,
  },
  {
    id: "news-republika-ekonomi",
    name: "Republika Ekonomi",
    url: "https://www.republika.co.id/rss/ekonomi",
    note: "RSS ekonomi Republika (gratis)",
    ttl: 300,
  },
  {
    id: "news-google-ekonomi",
    name: "Google News — Ekonomi Indonesia",
    url: "https://news.google.com/rss/search?q=ekonomi+Indonesia+OR+BI+Rate+OR+inflasi+OR+APBN+OR+rupiah&hl=id&gl=ID&ceid=ID:id",
    note: "Agregasi berita ekonomi Indonesia (Google News RSS, gratis)",
    ttl: 240,
  },
  {
    id: "news-cnbc-intl",
    name: "CNBC International Business",
    url: "https://www.cnbc.com/id/10001147/device/rss/rss.html",
    note: "RSS bisnis global CNBC (gratis)",
    ttl: 300,
    defaultTopic: "global",
  },
  {
    id: "news-bbc-business",
    name: "BBC Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    note: "RSS bisnis global BBC (gratis)",
    ttl: 300,
    defaultTopic: "global",
  },
  {
    id: "news-marketwatch",
    name: "MarketWatch",
    url: "https://feeds.content.dowjones.io/public/rss/mw_topstories",
    note: "RSS pasar global MarketWatch (gratis)",
    ttl: 300,
    defaultTopic: "global",
  },
]

const SOURCE_DEFS: SourceDef[] = [...CORE_SOURCE_DEFS, ...NEWS_SOURCE_DEFS]

type SourceState = {
  ok: boolean
  itemCount: number
  latencyMs: number | null
  lastSuccessAt: string | null
  error: string | null
}

type CacheEntry<T> = {
  value: T
  at: number
}

const cache = new Map<string, CacheEntry<unknown>>()
const inflight = new Map<string, Promise<unknown>>()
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
  timeoutMs = 15_000
) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/json, text/plain, */*",
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} dari ${new URL(url).host}`)
      }
      return response
    } catch (error) {
      const message = error instanceof Error ? error.message : ""
      const throttled =
        message.startsWith("HTTP 429") || message.startsWith("HTTP 5")
      const retryable =
        error instanceof Error &&
        (error.name === "TypeError" || error.name === "AbortError" || throttled)
      if (attempt === 0 && retryable) {
        await new Promise((resolve) => setTimeout(resolve, 700))
        continue
      }
      throw error
    }
  }
  throw new Error("Permintaan gagal")
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetchWithTimeout(url, init)
  return (await response.json()) as T
}

async function mapConcurrent<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let cursor = 0
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (cursor < items.length) {
        const index = cursor
        cursor += 1
        results[index] = await fn(items[index])
      }
    }
  )
  await Promise.all(workers)
  return results
}

async function runSource<T>(
  def: SourceDef,
  loader: () => Promise<T>,
  countItems: (value: T) => number
): Promise<T | null> {
  const now = Date.now()
  const hit = cache.get(def.id) as CacheEntry<T> | undefined
  if (hit && now - hit.at < def.ttl * 1000) {
    return hit.value
  }

  const running = inflight.get(def.id) as Promise<T> | undefined
  if (running) return running

  const promise = (async (): Promise<T | null> => {
    const started = now
    try {
      const value = await loader()
      cache.set(def.id, { value, at: Date.now() })
      sourceState.set(def.id, {
        ok: true,
        itemCount: countItems(value),
        latencyMs: Date.now() - started,
        lastSuccessAt: new Date().toISOString(),
        error: null,
      })
      return value
    } catch (error) {
      const previous = cache.get(def.id) as CacheEntry<T> | undefined
      const priorState = sourceState.get(def.id)
      sourceState.set(def.id, {
        ok: false,
        itemCount: previous ? countItems(previous.value) : 0,
        latencyMs: null,
        lastSuccessAt: priorState?.lastSuccessAt ?? null,
        error: errorMessage(error),
      })
      return previous?.value ?? null
    } finally {
      inflight.delete(def.id)
    }
  })()

  inflight.set(def.id, promise)
  return promise
}

/* ------------------------------ TradingView ------------------------------ */

type TvSymbol = {
  symbol: string
  group: MarketGroup
  fallbackName: string
}

const TV_SYMBOLS: TvSymbol[] = [
  // Indeks acuan
  { symbol: "IDX:COMPOSITE", group: "indeks", fallbackName: "IHSG" },
  { symbol: "IDX:IDX30", group: "indeks", fallbackName: "IDX30" },
  { symbol: "SP:SPX", group: "indeks", fallbackName: "S&P 500" },
  { symbol: "NASDAQ:NDX", group: "indeks", fallbackName: "NASDAQ-100" },
  { symbol: "TVC:IXIC", group: "indeks", fallbackName: "NASDAQ Composite" },
  { symbol: "DJ:DJI", group: "indeks", fallbackName: "Dow Jones" },
  { symbol: "TVC:NI225", group: "indeks", fallbackName: "Nikkei 225" },
  { symbol: "TVC:HSI", group: "indeks", fallbackName: "Hang Seng" },
  { symbol: "KRX:KOSPI", group: "indeks", fallbackName: "KOSPI" },
  { symbol: "BSE:SENSEX", group: "indeks", fallbackName: "BSE Sensex" },
  { symbol: "TVC:STI", group: "indeks", fallbackName: "Straits Times" },
  { symbol: "TVC:DXY", group: "indeks", fallbackName: "Dolar Index (DXY)" },
  // Saham IDX likuid
  { symbol: "IDX:BBCA", group: "saham", fallbackName: "Bank Central Asia" },
  { symbol: "IDX:BBRI", group: "saham", fallbackName: "Bank Rakyat Indonesia" },
  { symbol: "IDX:BMRI", group: "saham", fallbackName: "Bank Mandiri" },
  { symbol: "IDX:BBNI", group: "saham", fallbackName: "Bank Negara Indonesia" },
  { symbol: "IDX:TLKM", group: "saham", fallbackName: "Telkom Indonesia" },
  { symbol: "IDX:ASII", group: "saham", fallbackName: "Astra International" },
  { symbol: "IDX:GOTO", group: "saham", fallbackName: "GoTo Gojek Tokopedia" },
  { symbol: "IDX:ANTM", group: "saham", fallbackName: "Aneka Tambang" },
  { symbol: "IDX:ADRO", group: "saham", fallbackName: "Alamtri / Alam Tri" },
  { symbol: "IDX:AALI", group: "saham", fallbackName: "Astra Agro Lestari" },
  { symbol: "IDX:ICBP", group: "saham", fallbackName: "Indofood CBP" },
  {
    symbol: "IDX:INDF",
    group: "saham",
    fallbackName: "Indofood Sukses Makmur",
  },
  { symbol: "IDX:UNVR", group: "saham", fallbackName: "Unilever Indonesia" },
  { symbol: "IDX:KLBF", group: "saham", fallbackName: "Kalbe Farma" },
  { symbol: "IDX:PTBA", group: "saham", fallbackName: "Bukit Asam" },
  { symbol: "IDX:PGAS", group: "saham", fallbackName: "Perusahaan Gas Negara" },
  { symbol: "IDX:SMGR", group: "saham", fallbackName: "Semen Indonesia" },
  { symbol: "IDX:INTP", group: "saham", fallbackName: "Indocement" },
  { symbol: "IDX:CPIN", group: "saham", fallbackName: "Charoen Pokphand" },
  { symbol: "IDX:MDKA", group: "saham", fallbackName: "Merdeka Copper Gold" },
  { symbol: "IDX:BRPT", group: "saham", fallbackName: "Barito Pacific" },
  {
    symbol: "IDX:AMRT",
    group: "saham",
    fallbackName: "Sumber Alfaria Trijaya",
  },
  { symbol: "IDX:UNTR", group: "saham", fallbackName: "United Tractors" },
  { symbol: "IDX:AKRA", group: "saham", fallbackName: "AKR Corporindo" },
  { symbol: "IDX:MEDC", group: "saham", fallbackName: "Medco Energi" },
  { symbol: "IDX:ESSA", group: "saham", fallbackName: "Essa Industries" },
  { symbol: "IDX:EXCL", group: "saham", fallbackName: "XL Axiata" },
  { symbol: "IDX:ISAT", group: "saham", fallbackName: "Indosat Ooredoo" },
  // Valas
  { symbol: "FX_IDC:USDIDR", group: "valas", fallbackName: "USD/IDR" },
  { symbol: "FX_IDC:EURIDR", group: "valas", fallbackName: "EUR/IDR" },
  { symbol: "FX_IDC:SGDIDR", group: "valas", fallbackName: "SGD/IDR" },
  { symbol: "FX_IDC:JPYIDR", group: "valas", fallbackName: "JPY/IDR" },
  { symbol: "FX_IDC:CNYIDR", group: "valas", fallbackName: "CNY/IDR" },
  { symbol: "FX_IDC:GBPIDR", group: "valas", fallbackName: "GBP/IDR" },
  { symbol: "FX_IDC:AUDIDR", group: "valas", fallbackName: "AUD/IDR" },
  { symbol: "FX_IDC:MYRIDR", group: "valas", fallbackName: "MYR/IDR" },
  { symbol: "FX_IDC:HKDIDR", group: "valas", fallbackName: "HKD/IDR" },
  { symbol: "FX_IDC:KRWIDR", group: "valas", fallbackName: "KRW/IDR" },
  { symbol: "FX_IDC:THBIDR", group: "valas", fallbackName: "THB/IDR" },
  { symbol: "FX_IDC:CHFIDR", group: "valas", fallbackName: "CHF/IDR" },
  { symbol: "FX_IDC:CADIDR", group: "valas", fallbackName: "CAD/IDR" },
  // Obligasi acuan
  { symbol: "TVC:US10Y", group: "obligasi", fallbackName: "US Treasury 10Y" },
  { symbol: "TVC:US02Y", group: "obligasi", fallbackName: "US Treasury 2Y" },
  { symbol: "TVC:US30Y", group: "obligasi", fallbackName: "US Treasury 30Y" },
  { symbol: "TVC:ID10Y", group: "obligasi", fallbackName: "SUN Indonesia 10Y" },
  { symbol: "TVC:JP10Y", group: "obligasi", fallbackName: "JGB Jepang 10Y" },
  { symbol: "TVC:DE10Y", group: "obligasi", fallbackName: "Bund Jerman 10Y" },
  { symbol: "TVC:GB10Y", group: "obligasi", fallbackName: "Gilt Inggris 10Y" },
  // Komoditas
  { symbol: "COMEX:GC1!", group: "komoditas", fallbackName: "Emas (futures)" },
  { symbol: "COMEX:SI1!", group: "komoditas", fallbackName: "Perak (futures)" },
  {
    symbol: "COMEX:HG1!",
    group: "komoditas",
    fallbackName: "Tembaga (futures)",
  },
  {
    symbol: "NYMEX:PL1!",
    group: "komoditas",
    fallbackName: "Platinum (futures)",
  },
  {
    symbol: "ICEEUR:BRN1!",
    group: "komoditas",
    fallbackName: "Brent (futures)",
  },
  { symbol: "NYMEX:CL1!", group: "komoditas", fallbackName: "WTI (futures)" },
  {
    symbol: "NYMEX:NG1!",
    group: "komoditas",
    fallbackName: "Gas alam (futures)",
  },
  {
    symbol: "NYMEX:RB1!",
    group: "komoditas",
    fallbackName: "Bensin (futures)",
  },
  {
    symbol: "NYMEX:HO1!",
    group: "komoditas",
    fallbackName: "Diesel (futures)",
  },
  { symbol: "MYX:FCPO1!", group: "komoditas", fallbackName: "CPO (futures)" },
  { symbol: "ICEUS:KC1!", group: "komoditas", fallbackName: "Kopi Arabika" },
  { symbol: "ICEUS:SB1!", group: "komoditas", fallbackName: "Gula" },
  { symbol: "ICEUS:CC1!", group: "komoditas", fallbackName: "Kakao" },
  { symbol: "ICEUS:CT1!", group: "komoditas", fallbackName: "Kapas" },
  // Kripto
  { symbol: "BINANCE:BTCUSDT", group: "kripto", fallbackName: "Bitcoin" },
  { symbol: "BINANCE:ETHUSDT", group: "kripto", fallbackName: "Ethereum" },
  { symbol: "BINANCE:BNBUSDT", group: "kripto", fallbackName: "BNB" },
  { symbol: "BINANCE:SOLUSDT", group: "kripto", fallbackName: "Solana" },
  { symbol: "BINANCE:XRPUSDT", group: "kripto", fallbackName: "XRP" },
  { symbol: "BINANCE:ADAUSDT", group: "kripto", fallbackName: "Cardano" },
  { symbol: "BINANCE:DOGEUSDT", group: "kripto", fallbackName: "Dogecoin" },
]

type TvRow = {
  s: string
  d: Array<string | number | null>
}

function parseDelay(mode: string | null): number | null {
  if (!mode) return null
  if (mode === "streaming") return 0
  const match = mode.match(/(\d+)$/)
  return match ? Number(match[1]) : null
}

async function loadMarkets(): Promise<MarketQuote[]> {
  const data = await fetchJson<{ totalCount?: number; data?: TvRow[] }>(
    "https://scanner.tradingview.com/global/scan",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbols: { tickers: TV_SYMBOLS.map((item) => item.symbol) },
        columns: [
          "name",
          "description",
          "close",
          "change",
          "change_abs",
          "volume",
          "currency",
          "exchange",
          "update_mode",
        ],
      }),
    }
  )

  const bySymbol = new Map<string, TvRow>()
  for (const row of data.data ?? []) bySymbol.set(row.s, row)

  const quotes: MarketQuote[] = []
  for (const def of TV_SYMBOLS) {
    const row = bySymbol.get(def.symbol)
    if (!row) continue
    const [
      name,
      description,
      close,
      change,
      changeAbs,
      ,
      currency,
      exchange,
      updateMode,
    ] = row.d
    if (typeof close !== "number" || !Number.isFinite(close)) continue
    const delaySeconds = parseDelay(
      typeof updateMode === "string" ? updateMode : null
    )

    quotes.push({
      id: def.symbol,
      symbol:
        def.symbol === "IDX:COMPOSITE"
          ? "IHSG"
          : typeof name === "string"
            ? name
            : def.symbol,
      name: typeof description === "string" ? description : def.fallbackName,
      group: def.group,
      value: close,
      changePercent:
        typeof change === "number" && Number.isFinite(change) ? change : null,
      changeAbs:
        typeof changeAbs === "number" && Number.isFinite(changeAbs)
          ? changeAbs
          : null,
      currency: typeof currency === "string" ? currency : null,
      exchange: typeof exchange === "string" ? exchange : "",
      delaySeconds,
      source: "TradingView Scanner",
      sourceUrl: `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(def.symbol)}`,
    })
  }

  if (quotes.length === 0) {
    throw new Error("TradingView Scanner tidak mengembalikan kuotasi")
  }
  return quotes
}

/* ------------------------------ Frankfurter ------------------------------ */

const FX_NAMES: Record<string, string> = {
  USD: "Dolar AS",
  EUR: "Euro",
  SGD: "Dolar Singapura",
  JPY: "Yen Jepang",
  CNY: "Yuan Tiongkok",
  GBP: "Poundsterling",
  AUD: "Dolar Australia",
  MYR: "Ringgit Malaysia",
  THB: "Baht Thailand",
  KRW: "Won Korea",
  HKD: "Dolar Hong Kong",
}

const FX_ORDER = [
  "USD",
  "EUR",
  "SGD",
  "JPY",
  "CNY",
  "GBP",
  "AUD",
  "MYR",
  "THB",
  "KRW",
  "HKD",
]

async function loadFx(): Promise<{ rates: FxRate[]; date: string | null }> {
  const codes = FX_ORDER.filter((code) => code !== "USD").join(",")
  const data = await fetchJson<{
    date?: string
    rates?: Record<string, number>
  }>(`https://api.frankfurter.app/latest?from=USD&to=IDR,${codes}`)
  const idr = data.rates?.IDR
  if (typeof idr !== "number") {
    throw new Error("Frankfurter tidak mengembalikan kurs IDR")
  }

  const rates: FxRate[] = []
  for (const code of FX_ORDER) {
    const perUsd = code === "USD" ? 1 : data.rates?.[code]
    if (typeof perUsd !== "number" || perUsd <= 0) continue
    rates.push({
      code,
      name: FX_NAMES[code] ?? code,
      idrPerUnit: idr / perUsd,
    })
  }

  return { rates, date: data.date ?? null }
}

/* ------------------------------- World Bank ------------------------------ */

const MACRO_DEFS = [
  {
    id: "gdp-growth",
    code: "NY.GDP.MKTP.KD.ZG",
    name: "Pertumbuhan PDB",
    unit: "%",
    decimals: 1,
  },
  {
    id: "gdp",
    code: "NY.GDP.MKTP.CD",
    name: "PDB nominal",
    unit: "USD",
    decimals: 0,
  },
  {
    id: "gdp-per-capita",
    code: "NY.GDP.PCAP.CD",
    name: "PDB per kapita",
    unit: "USD",
    decimals: 0,
  },
  {
    id: "inflation",
    code: "FP.CPI.TOTL.ZG",
    name: "Inflasi harga konsumen",
    unit: "%",
    decimals: 1,
  },
  {
    id: "unemployment",
    code: "SL.UEM.TOTL.ZS",
    name: "Pengangguran",
    unit: "%",
    decimals: 1,
  },
  {
    id: "population",
    code: "SP.POP.TOTL",
    name: "Populasi",
    unit: "jiwa",
    decimals: 0,
  },
  {
    id: "exports",
    code: "NE.EXP.GNFS.ZS",
    name: "Ekspor (% PDB)",
    unit: "%",
    decimals: 1,
  },
  {
    id: "trade",
    code: "NE.TRD.GNFS.ZS",
    name: "Perdagangan (% PDB)",
    unit: "%",
    decimals: 1,
  },
  {
    id: "fdi",
    code: "BX.KLT.DINV.WD.GD.ZS",
    name: "Investasi asing (% PDB)",
    unit: "%",
    decimals: 2,
  },
  {
    id: "current-account",
    code: "BN.CAB.XOKA.GD.ZS",
    name: "Transaksi berjalan (% PDB)",
    unit: "%",
    decimals: 2,
  },
  {
    id: "manufacturing",
    code: "NV.IND.MANF.ZS",
    name: "Industri manufaktur (% PDB)",
    unit: "%",
    decimals: 1,
  },
  {
    id: "lending-rate",
    code: "FR.INR.LEND",
    name: "Suku bunga pinjaman",
    unit: "%",
    decimals: 2,
  },
  {
    id: "gini",
    code: "SI.POV.GINI",
    name: "Indeks Gini",
    unit: "poin",
    decimals: 1,
  },
  {
    id: "internet",
    code: "IT.NET.USER.ZS",
    name: "Pengguna internet",
    unit: "%",
    decimals: 1,
  },
  {
    id: "electricity",
    code: "EG.ELC.ACCS.ZS",
    name: "Akses listrik",
    unit: "%",
    decimals: 1,
  },
  {
    id: "life-expectancy",
    code: "SP.DYN.LE00.IN",
    name: "Harapan hidup",
    unit: "tahun",
    decimals: 1,
  },
  {
    id: "tertiary",
    code: "SE.TER.ENRR",
    name: "Partisipasi pendidikan tinggi",
    unit: "%",
    decimals: 1,
  },
] as const

type WorldBankResponse = [
  unknown,
  Array<{
    date?: string
    value?: number | null
  }> | null,
]

async function loadMacro(): Promise<MacroIndicator[]> {
  const results = await mapConcurrent(MACRO_DEFS, 4, (def) =>
    fetchJson<WorldBankResponse>(
      `https://api.worldbank.org/v2/country/IDN/indicator/${def.code}?format=json&per_page=12&date=2018:2026`
    ).catch(() => null)
  )

  const indicators: MacroIndicator[] = []
  results.forEach((result, index) => {
    const def = MACRO_DEFS[index]
    const rows = result?.[1]
    if (!rows) return
    const latest = rows.find(
      (row) => typeof row.value === "number" && Number.isFinite(row.value)
    )
    if (!latest || typeof latest.value !== "number" || !latest.date) return
    indicators.push({
      id: def.id,
      name: def.name,
      value: latest.value,
      unit: def.unit,
      year: latest.date,
      decimals: def.decimals,
    })
  })

  if (indicators.length === 0) {
    throw new Error("World Bank tidak mengembalikan indikator")
  }
  return indicators
}

/* ------------------------------- CoinGecko ------------------------------- */

type CoinPrice = {
  usd?: number
  idr?: number
  usd_24h_change?: number
  idr_24h_change?: number
}

async function loadCrypto(): Promise<{
  assets: CryptoAsset[]
  marketCapUsd: number | null
  volume24hUsd: number | null
  btcDominance: number | null
  ethDominance: number | null
  activeAssets: number | null
}> {
  const [pricesResult, globalResult] = await Promise.allSettled([
    fetchJson<Record<string, CoinPrice>>(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,binancecoin,solana,ripple,cardano,dogecoin&vs_currencies=usd,idr&include_24hr_change=true&include_last_updated_at=true"
    ),
    fetchJson<{
      data?: {
        total_market_cap?: { usd?: number }
        total_volume?: { usd?: number }
        market_cap_percentage?: { btc?: number; eth?: number }
        active_cryptocurrencies?: number
      }
    }>("https://api.coingecko.com/api/v3/global"),
  ])

  if (
    pricesResult.status === "rejected" &&
    globalResult.status === "rejected"
  ) {
    throw pricesResult.reason
  }

  const defs = [
    { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
    { id: "ethereum", symbol: "ETH", name: "Ethereum" },
    { id: "binancecoin", symbol: "BNB", name: "BNB" },
    { id: "solana", symbol: "SOL", name: "Solana" },
    { id: "ripple", symbol: "XRP", name: "XRP" },
    { id: "cardano", symbol: "ADA", name: "Cardano" },
    { id: "dogecoin", symbol: "DOGE", name: "Dogecoin" },
  ]
  const assets: CryptoAsset[] = []
  if (pricesResult.status === "fulfilled") {
    for (const def of defs) {
      const price = pricesResult.value[def.id]
      if (
        !price ||
        typeof price.usd !== "number" ||
        typeof price.idr !== "number"
      ) {
        continue
      }
      assets.push({
        id: def.id,
        symbol: def.symbol,
        name: def.name,
        usd: price.usd,
        idr: price.idr,
        change24h:
          typeof price.idr_24h_change === "number"
            ? price.idr_24h_change
            : typeof price.usd_24h_change === "number"
              ? price.usd_24h_change
              : null,
      })
    }
  }

  const globalData =
    globalResult.status === "fulfilled" ? globalResult.value.data : undefined

  return {
    assets,
    marketCapUsd: globalData?.total_market_cap?.usd ?? null,
    volume24hUsd: globalData?.total_volume?.usd ?? null,
    btcDominance: globalData?.market_cap_percentage?.btc ?? null,
    ethDominance: globalData?.market_cap_percentage?.eth ?? null,
    activeAssets: globalData?.active_cryptocurrencies ?? null,
  }
}

/* ----------------------------- Alternative.me ---------------------------- */

async function loadFearGreed(): Promise<{
  value: number
  label: string
  asOf: string | null
}> {
  const data = await fetchJson<{
    data?: Array<{
      value?: string
      value_classification?: string
      timestamp?: string
    }>
  }>("https://api.alternative.me/fng/?limit=1")
  const row = data.data?.[0]
  const value = Number.parseInt(row?.value ?? "", 10)
  if (!Number.isFinite(value)) {
    throw new Error("Alternative.me tidak mengembalikan nilai sentimen")
  }
  return {
    value,
    label: row?.value_classification ?? "Tidak diketahui",
    asOf:
      row?.timestamp && Number.isFinite(Number(row.timestamp))
        ? new Date(Number(row.timestamp) * 1000).toISOString()
        : null,
  }
}

/* --------------------------- World Bank peers ---------------------------- */

const PEER_COUNTRIES = [
  { code: "IDN", name: "Indonesia" },
  { code: "MYS", name: "Malaysia" },
  { code: "SGP", name: "Singapura" },
  { code: "THA", name: "Thailand" },
  { code: "VNM", name: "Vietnam" },
  { code: "PHL", name: "Filipina" },
] as const

async function loadPeers(): Promise<PeerEconomy[]> {
  const rows = await mapConcurrent(PEER_COUNTRIES, 3, async (country) => {
    const [growth, perCapita, inflation] = await Promise.all(
      ["NY.GDP.MKTP.KD.ZG", "NY.GDP.PCAP.CD", "FP.CPI.TOTL.ZG"].map((code) =>
        fetchJson<WorldBankResponse>(
          `https://api.worldbank.org/v2/country/${country.code}/indicator/${code}?format=json&per_page=12&date=2018:2026`
        ).catch(() => null)
      )
    )
    const latest = (result: WorldBankResponse | null) =>
      result?.[1]?.find(
        (row) => typeof row.value === "number" && Number.isFinite(row.value)
      ) ?? null
    const g = latest(growth)
    const pc = latest(perCapita)
    const inf = latest(inflation)
    return {
      code: country.code,
      name: country.name,
      gdpGrowth: g?.value ?? null,
      gdpPerCapitaUsd: pc?.value ?? null,
      inflation: inf?.value ?? null,
      year: g?.date ?? pc?.date ?? inf?.date ?? null,
    } satisfies PeerEconomy
  })
  if (rows.every((row) => row.gdpGrowth === null)) {
    throw new Error("World Bank tidak mengembalikan data pembanding")
  }
  return rows
}

/* ---------------------------- Berita ekonomi ----------------------------- */

const TOPIC_RULES: Array<{ topic: EconomyNewsTopic; pattern: RegExp }> = [
  {
    topic: "moneter",
    pattern:
      /\b(bank indonesia|bi[- ]?rate|suku bunga|inflasi|rupiah|ojk|lps|bank|moneter|likuiditas|kredit|kpr|deposito|bunga acuan)\b/i,
  },
  {
    topic: "pasar",
    pattern:
      /\b(ihsg|saham|bursa|indeks|obligasi|sbn|surat berharga|emas|antam|dolar|valas|kripto|bitcoin|reksa dana|komoditas)\b/i,
  },
  {
    topic: "fiskal",
    pattern:
      /\b(apbn|pajak|anggaran|belanja negara|defisit|utang|penerimaan negara|bea cukai|subsidi|pungutan)\b/i,
  },
  {
    topic: "dagang",
    pattern:
      /\b(ekspor|impor|perdagangan|neraca dagang|tarif|wto|logistik|pelabuhan|tol laut)\b/i,
  },
  {
    topic: "energi",
    pattern:
      /\b(minyak|gas|batu bara|listrik|pln|lpg|bbm|nikel|tambang|energi|solar|pertalite|ebt|smelter)\b/i,
  },
  {
    topic: "korporasi",
    pattern:
      /\b(ipo|emiten|laba|rugi|merger|akuisisi|investasi|pabrik|perusahaan|holding|bumn|startup|phk|tenaga kerja|ump|umk)\b/i,
  },
  {
    topic: "global",
    pattern:
      /\b(the fed|fed|amerika|tiongkok|china|jepang|eropa|global|internasional|trump|resesi|pasar dunia)\b/i,
  },
]

function classifyNewsTopic(
  text: string,
  defaultTopic: EconomyNewsTopic = "umum"
): EconomyNewsTopic {
  for (const rule of TOPIC_RULES) {
    if (rule.pattern.test(text)) return rule.topic
  }
  return defaultTopic
}

function newsId(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) | 0
  }
  return Math.abs(hash).toString(36)
}

async function loadNewsSource(def: NewsSourceDef): Promise<EconomyNewsItem[]> {
  const response = await fetchWithTimeout(
    def.url,
    {
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml, */*",
      },
    },
    12_000
  )
  const xml = await response.text()
  const items = parseNewsFeed(xml, 12)
  if (items.length === 0) {
    throw new Error("RSS tidak berisi item yang bisa dibaca")
  }
  return items.map((item) => {
    const { title, outlet } = splitOutletSuffix(item.title, item.outlet)
    const source = outlet ?? def.name
    const text = `${title} ${item.description}`
    const topic = classifyNewsTopic(text, def.defaultTopic ?? "umum")
    const url = item.link.startsWith("http") ? item.link : def.url
    return {
      id: `${def.id}-${newsId(`${item.link || title}-${item.occurredAt ?? ""}`)}`,
      title,
      url,
      source,
      sourceId: def.id,
      summary: item.description,
      publishedAt: item.occurredAt,
      topic,
      topicLabel: economyNewsTopicLabel[topic],
    }
  })
}

function normalizeNewsTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function mergeEconomyNews(
  groups: Array<EconomyNewsItem[] | null>
): EconomyNewsItem[] {
  const seen = new Set<string>()
  const merged: EconomyNewsItem[] = []
  for (const item of groups.flat()) {
    if (!item) continue
    const key = normalizeNewsTitle(item.title)
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push(item)
  }
  merged.sort((a, b) => {
    const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
    const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
    return timeB - timeA
  })
  return merged.slice(0, 60)
}

/* ------------------------------- Snapshot -------------------------------- */

let snapshotCache: { at: number; snapshot: EconomySnapshot } | null = null
let snapshotInflight: Promise<EconomySnapshot> | null = null

export async function getEconomySnapshot(): Promise<EconomySnapshot> {
  if (snapshotCache && Date.now() - snapshotCache.at < 10_000) {
    return snapshotCache.snapshot
  }
  if (snapshotInflight) return snapshotInflight

  const promise = (async () => {
    const [quotes, fx, macro, peers, crypto, fearGreed, ...newsGroups] =
      await Promise.all([
        runSource(CORE_SOURCE_DEFS[0], loadMarkets, (value) => value.length),
        runSource(CORE_SOURCE_DEFS[1], loadFx, (value) => value.rates.length),
        runSource(CORE_SOURCE_DEFS[2], loadMacro, (value) => value.length),
        runSource(CORE_SOURCE_DEFS[3], loadPeers, (value) => value.length),
        runSource(
          CORE_SOURCE_DEFS[4],
          loadCrypto,
          (value) => value.assets.length + 3
        ),
        runSource(CORE_SOURCE_DEFS[5], loadFearGreed, () => 1),
        ...NEWS_SOURCE_DEFS.map((def) =>
          runSource(
            def,
            () => loadNewsSource(def),
            (value) => value.length
          )
        ),
      ])

    const sources: EconomySource[] = SOURCE_DEFS.map((def) => {
      const state = sourceState.get(def.id)
      return {
        id: def.id,
        name: def.name,
        url: def.url,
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

    const lastSuccessAt = sources.reduce<string | null>((latest, source) => {
      if (!source.lastSuccessAt) return latest
      if (!latest) return source.lastSuccessAt
      return new Date(source.lastSuccessAt) > new Date(latest)
        ? source.lastSuccessAt
        : latest
    }, null)

    const marketQuotes = quotes ?? []
    const economyNews = mergeEconomyNews(newsGroups)
    const newsSourceIds = new Set(NEWS_SOURCE_DEFS.map((def) => def.id))
    const newsSources = sources.filter((source) => newsSourceIds.has(source.id))
    const newsNewestAt =
      economyNews.find((item) => item.publishedAt)?.publishedAt ?? null
    const cryptoSection: CryptoSection | null = crypto
      ? { ...crypto, fearGreed: fearGreed ?? null }
      : fearGreed
        ? {
            assets: [],
            marketCapUsd: null,
            volume24hUsd: null,
            btcDominance: null,
            ethDominance: null,
            activeAssets: null,
            fearGreed,
          }
        : null

    const snapshot: EconomySnapshot = {
      generatedAt: new Date().toISOString(),
      timezone: TIMEZONE,
      summary: {
        quotes: marketQuotes.length,
        gainers: marketQuotes.filter((quote) => (quote.changePercent ?? 0) > 0)
          .length,
        losers: marketQuotes.filter((quote) => (quote.changePercent ?? 0) < 0)
          .length,
        sourcesOnline: sources.filter((source) => source.ok).length,
        sourcesTotal: sources.length,
        medianLatencyMs: medianLatency,
        lastSuccessAt,
        news: economyNews.length,
        newsNewestAt,
        newsSourcesOnline: newsSources.filter((source) => source.ok).length,
        newsSourcesTotal: newsSources.length,
      },
      quotes: marketQuotes,
      fx: fx?.rates ?? [],
      fxDate: fx?.date ?? null,
      macro: macro ?? [],
      peers: peers ?? [],
      crypto: cryptoSection,
      news: economyNews,
      sources,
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

export function getEconomyConfig() {
  return {
    timezone: TIMEZONE,
    sources: SOURCE_DEFS.map((def) => ({ ...def, ttlSeconds: def.ttl })),
  }
}
