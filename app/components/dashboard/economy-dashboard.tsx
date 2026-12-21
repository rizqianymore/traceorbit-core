import { useEffect, useState } from "react"
import { useRevalidator } from "react-router"
import {
  ArrowDownRight,
  ArrowUpRight,
  Bitcoin,
  CloudSun,
  Database,
  ExternalLink,
  Globe2,
  Landmark,
  LineChart,
  Newspaper,
  Plane,
  RefreshCw,
} from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import {
  formatCompact,
  formatNumber,
  formatPercent,
  formatRupiah,
  marketGroupLabel,
  marketGroupOrder,
  quoteDelayLabel,
  type EconomySnapshot,
  type EconomySource,
  type MacroIndicator,
  type MarketQuote,
  type PeerEconomy,
} from "~/lib/economy-types"
import { formatWib, type LiveSignal, type LiveSnapshot } from "~/lib/live-types"

const KEY_LABELS: Record<string, string> = {
  "IDX:COMPOSITE": "IHSG",
  "SP:SPX": "S&P 500",
  "FX_IDC:USDIDR": "USD/IDR",
  "TVC:ID10Y": "SUN 10Y",
  "COMEX:GC1!": "Emas",
  "ICEEUR:BRN1!": "Brent",
  "BINANCE:BTCUSDT": "Bitcoin",
}

const KEY_QUOTES = [
  "IDX:COMPOSITE",
  "SP:SPX",
  "FX_IDC:USDIDR",
  "TVC:ID10Y",
  "COMEX:GC1!",
  "ICEEUR:BRN1!",
  "BINANCE:BTCUSDT",
]

function changeColor(value: number | null) {
  if (value === null || value === 0) return "text-muted-foreground"
  return value > 0 ? "text-emerald-400" : "text-red-400"
}

function quoteValue(quote: MarketQuote) {
  if (quote.group === "valas") return formatNumber(quote.value, 0)
  if (quote.group === "obligasi") return `${formatNumber(quote.value, 2)}%`
  if (quote.value < 10) return formatNumber(quote.value, 3)
  return formatNumber(quote.value, 2)
}

function macroValue(indicator: MacroIndicator) {
  if (indicator.unit === "%") {
    return `${formatNumber(indicator.value, indicator.decimals)}%`
  }
  if (indicator.unit === "USD") {
    return `US$${formatCompact(indicator.value)}`
  }
  return `${formatCompact(indicator.value)} ${indicator.unit}`
}

function Change({
  value,
  className = "",
}: {
  value: number | null
  className?: string
}) {
  if (value === null) return <span className="text-muted-foreground">—</span>
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={`inline-flex items-center gap-0.5 tabular-nums ${changeColor(value)} ${className}`}
    >
      <Icon className="size-3" />
      {formatPercent(value)}
    </span>
  )
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`size-1.5 shrink-0 rounded-full ${ok ? "bg-emerald-400" : "bg-red-400"}`}
    />
  )
}

function SourceRow({ source }: { source: EconomySource }) {
  return (
    <li className="flex flex-col gap-0.5 py-1.5">
      <div className="flex items-center justify-between gap-2">
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium hover:underline"
        >
          <StatusDot ok={source.ok} />
          <span className="truncate">{source.name}</span>
        </a>
        <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
          {source.ok ? `${source.latencyMs ?? "—"} ms` : "gagal"}
        </span>
      </div>
      <p className="pl-3 text-[10px] text-muted-foreground">
        {source.ok
          ? `${source.itemCount} item · cache ${source.ttlSeconds} dtk`
          : (source.error ?? "Tidak tersedia")}
      </p>
      {source.lastSuccessAt ? (
        <p className="pl-3 text-[9px] text-muted-foreground/70">
          Sukses {formatWib(source.lastSuccessAt)}
        </p>
      ) : null}
    </li>
  )
}

export function EconomyDashboard({
  economy,
  news,
  support,
}: {
  economy: EconomySnapshot
  news: LiveSignal[]
  support: {
    summary: LiveSnapshot["summary"]
    sources: LiveSnapshot["sources"]
  }
}) {
  const revalidator = useRevalidator()
  const [snapshot, setSnapshot] = useState(economy)
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    setSnapshot(economy)
  }, [economy])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      if (revalidator.state === "idle") revalidator.revalidate()
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, revalidator])

  const refreshing = revalidator.state !== "idle"
  const quotes = snapshot.quotes
  const keyQuotes = KEY_QUOTES.map((id) =>
    quotes.find((quote) => quote.id === id)
  ).filter((quote): quote is MarketQuote => Boolean(quote))

  return (
    <div className="h-svh overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-muted-foreground">
              <LineChart className="size-4" />
              <span className="text-xs tracking-wide uppercase">
                Ekonomi live
              </span>
            </div>
            <h1 className="text-2xl font-medium tracking-tight">
              Pasar, makro, dan sentimen dalam satu snapshot.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Kuotasi pasar dari TradingView Scanner, kurs referensi ECB,
              indikator tahunan World Bank untuk Indonesia dan pembanding
              ASEAN, kripto CoinGecko, serta sentimen Alternative.me. Semua
              angka berasal dari sumber publik, tanpa data contoh.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[10px]">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
              </span>
              LIVE · {snapshot.summary.sourcesOnline}/
              {snapshot.summary.sourcesTotal} sumber
            </span>
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {formatWib(snapshot.generatedAt, { second: "2-digit" })}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  revalidator.state === "idle" && revalidator.revalidate()
                }
                className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <RefreshCw
                  className={`size-3 ${refreshing ? "animate-spin" : ""}`}
                />
                {refreshing ? "Memuat" : "Segarkan"}
              </button>
              <span className="text-muted-foreground/40">·</span>
              <button
                type="button"
                onClick={() => setAutoRefresh((value) => !value)}
                aria-pressed={autoRefresh}
                className="text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                Auto 60 dtk {autoRefresh ? "aktif" : "mati"}
              </button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {keyQuotes.map((quote) => (
            <div
              key={quote.id}
              className="flex flex-col gap-0.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2"
            >
              <span className="truncate text-[9px] tracking-wide text-muted-foreground uppercase">
                {KEY_LABELS[quote.id] ?? quote.symbol}
              </span>
              <span className="truncate text-sm font-medium tabular-nums">
                {quoteValue(quote)}
              </span>
              <Change value={quote.changePercent} className="text-[10px]" />
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <LineChart className="size-4" />
                  Pasar
                </CardTitle>
                <CardDescription className="text-xs">
                  {quotes.length} kuotasi · {snapshot.summary.gainers} naik ·{" "}
                  {snapshot.summary.losers} turun · label keterlambatan mengikuti
                  sumber
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {quotes.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Kuotasi pasar tidak tersedia saat ini.
                  </p>
                ) : (
                  marketGroupOrder.map((group) => {
                    const rows = quotes.filter(
                      (quote) => quote.group === group
                    )
                    if (rows.length === 0) return null
                    return (
                      <div key={group} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <h3 className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                            {marketGroupLabel[group]}
                          </h3>
                          <span className="text-[9px] text-muted-foreground/60">
                            {rows.length} simbol
                          </span>
                        </div>
                        <div className="flex flex-col divide-y divide-white/5">
                          {rows.map((quote) => (
                            <div
                              key={quote.id}
                              className="grid grid-cols-[minmax(0,1fr)_auto_4.5rem] items-center gap-3 py-1.5"
                            >
                              <div className="flex min-w-0 flex-col">
                                <span className="flex items-center gap-1.5">
                                  <a
                                    href={quote.sourceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="truncate text-[11px] font-medium hover:underline"
                                  >
                                    {quote.symbol}
                                  </a>
                                  {quote.delaySeconds !== null &&
                                  quote.delaySeconds > 0 ? (
                                    <span className="shrink-0 rounded border border-white/10 px-1 text-[8px] text-muted-foreground">
                                      {quoteDelayLabel(quote.delaySeconds)}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="truncate text-[10px] text-muted-foreground">
                                  {quote.name}
                                </span>
                              </div>
                              <span className="text-right text-[11px] font-medium tabular-nums">
                                {quoteValue(quote)}
                              </span>
                              <Change
                                value={quote.changePercent}
                                className="justify-end text-[10px]"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Landmark className="size-4" />
                  Makro Indonesia
                </CardTitle>
                <CardDescription className="text-xs">
                  World Bank Open Data · indikator tahunan, bukan data harian
                </CardDescription>
              </CardHeader>
              <CardContent>
                {snapshot.macro.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Indikator makro tidak tersedia saat ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {snapshot.macro.map((indicator) => (
                      <div
                        key={indicator.id}
                        className="flex flex-col gap-0.5 rounded-md bg-white/[0.03] px-3 py-2"
                      >
                        <span className="text-[9px] leading-tight tracking-wide text-muted-foreground uppercase">
                          {indicator.name}
                        </span>
                        <span className="text-base font-medium tabular-nums">
                          {macroValue(indicator)}
                        </span>
                        <span className="text-[9px] text-muted-foreground">
                          Tahun {indicator.year}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Globe2 className="size-4" />
                  Pembanding ASEAN
                </CardTitle>
                <CardDescription className="text-xs">
                  World Bank · pertumbuhan PDB, PDB per kapita, dan inflasi
                  tahun terakhir yang tersedia
                </CardDescription>
              </CardHeader>
              <CardContent>
                {snapshot.peers.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Data pembanding tidak tersedia saat ini.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[10px]">
                      <thead>
                        <tr className="text-muted-foreground">
                          <th className="pb-1 font-medium">Negara</th>
                          <th className="pb-1 text-right font-medium">PDB</th>
                          <th className="pb-1 text-right font-medium">PDB/kapita</th>
                          <th className="pb-1 text-right font-medium">Inflasi</th>
                          <th className="pb-1 text-right font-medium">Tahun</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {snapshot.peers.map((peer: PeerEconomy) => (
                          <tr key={peer.code}>
                            <td className="py-1.5">
                              <span className="font-medium">{peer.name}</span>
                              <span className="ml-1 text-muted-foreground">
                                {peer.code}
                              </span>
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              <Change value={peer.gdpGrowth} className="justify-end" />
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              {peer.gdpPerCapitaUsd !== null
                                ? `US$${formatCompact(peer.gdpPerCapitaUsd)}`
                                : "—"}
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              {peer.inflation !== null
                                ? `${formatNumber(peer.inflation, 1)}%`
                                : "—"}
                            </td>
                            <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                              {peer.year ?? "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Newspaper className="size-4" />
                  Berita ekonomi
                </CardTitle>
                <CardDescription className="text-xs">
                  Judul dari kanal RSS ekonomi dan nasional, bukan analisis
                </CardDescription>
              </CardHeader>
              <CardContent>
                {news.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Belum ada berita dari kanal RSS.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y divide-white/5">
                    {news.slice(0, 12).map((item) => (
                      <li key={item.id}>
                        <a
                          href={item.url ?? "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-start gap-2 py-2 transition-colors hover:text-foreground"
                        >
                          <span
                            className="mt-1.5 size-1 shrink-0 rounded-full bg-emerald-400/70"
                            aria-hidden
                          />
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-[11px] leading-snug">
                              {item.title}
                            </span>
                            <span className="text-[9px] text-muted-foreground">
                              {item.source} · {formatWib(item.occurredAt)} ·{" "}
                              {item.metric}
                            </span>
                          </span>
                          <ExternalLink className="mt-1 size-3 shrink-0 text-muted-foreground" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Globe2 className="size-4" />
                  Valuta asing
                </CardTitle>
                <CardDescription className="text-xs">
                  {snapshot.fxDate
                    ? `Kurs referensi ECB ${snapshot.fxDate} · bukan kurs transaksi`
                    : "Kurs referensi harian ECB"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {snapshot.fx.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Kurs tidak tersedia saat ini.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y divide-white/5">
                    {snapshot.fx.map((rate) => (
                      <li
                        key={rate.code}
                        className="flex items-center justify-between gap-2 py-1.5"
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="text-[11px] font-medium">
                            {rate.code}
                          </span>
                          <span className="truncate text-[9px] text-muted-foreground">
                            {rate.name}
                          </span>
                        </span>
                        <span className="text-right text-[11px] tabular-nums">
                          {formatRupiah(
                            rate.idrPerUnit,
                            rate.idrPerUnit < 1000 ? 2 : 0
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[9px] text-muted-foreground">
                  IDR per 1 unit mata uang. Sumber: Frankfurter (ECB).
                </p>
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Bitcoin className="size-4" />
                  Kripto & sentimen
                </CardTitle>
                <CardDescription className="text-xs">
                  CoinGecko dan Alternative.me
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {!snapshot.crypto ? (
                  <p className="text-xs text-muted-foreground">
                    Data kripto tidak tersedia saat ini.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      {snapshot.crypto.assets.map((asset) => (
                        <div
                          key={asset.id}
                          className="flex items-center justify-between gap-2 rounded-md bg-white/[0.03] px-2.5 py-2"
                        >
                          <span className="flex flex-col">
                            <span className="text-[11px] font-medium">
                              {asset.symbol}
                            </span>
                            <span className="text-[9px] text-muted-foreground">
                              {asset.name}
                            </span>
                          </span>
                          <span className="flex flex-col items-end">
                            <span className="text-[11px] tabular-nums">
                              {formatRupiah(asset.idr, 0)}
                            </span>
                            <span className="flex items-center gap-1 text-[9px] text-muted-foreground">
                              ${formatNumber(asset.usd, 2)}
                              <Change
                                value={asset.change24h}
                                className="text-[9px]"
                              />
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>

                    <dl className="flex flex-col gap-1 text-[10px]">
                      {[
                        {
                          label: "Kapitalisasi pasar",
                          value:
                            snapshot.crypto.marketCapUsd !== null
                              ? `US$${formatCompact(snapshot.crypto.marketCapUsd)}`
                              : "—",
                        },
                        {
                          label: "Volume 24 jam",
                          value:
                            snapshot.crypto.volume24hUsd !== null
                              ? `US$${formatCompact(snapshot.crypto.volume24hUsd)}`
                              : "—",
                        },
                        {
                          label: "Dominasi BTC / ETH",
                          value:
                            snapshot.crypto.btcDominance !== null
                              ? `${formatNumber(snapshot.crypto.btcDominance, 1)}% / ${
                                  snapshot.crypto.ethDominance !== null
                                    ? `${formatNumber(snapshot.crypto.ethDominance, 1)}%`
                                    : "—"
                                }`
                              : "—",
                        },
                        {
                          label: "Aset aktif",
                          value:
                            snapshot.crypto.activeAssets !== null
                              ? formatNumber(snapshot.crypto.activeAssets, 0)
                              : "—",
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-2"
                        >
                          <dt className="text-muted-foreground">{item.label}</dt>
                          <dd className="text-right font-medium tabular-nums">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {snapshot.crypto.fearGreed ? (
                      <div className="flex items-center justify-between gap-2 rounded-md bg-white/[0.03] px-2.5 py-2">
                        <div className="flex flex-col">
                          <span className="text-[9px] tracking-wide text-muted-foreground uppercase">
                            Fear & Greed
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {snapshot.crypto.fearGreed.label}
                          </span>
                        </div>
                        <span className="text-2xl font-medium tabular-nums">
                          {snapshot.crypto.fearGreed.value}
                        </span>
                      </div>
                    ) : null}
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/[0.02]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Database className="size-4" />
                  Sistem data
                </CardTitle>
                <CardDescription className="text-xs">
                  Status pipeline ekonomi saat snapshot dibuat
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ul className="flex flex-col divide-y divide-white/5">
                  {snapshot.sources.map((source) => (
                    <SourceRow key={source.id} source={source} />
                  ))}
                </ul>

                <div className="flex flex-col gap-1">
                  <h3 className="flex items-center gap-1.5 text-[9px] font-medium tracking-wider text-muted-foreground uppercase">
                    <Plane className="size-3" />
                    Pendukung live
                  </h3>
                  <ul className="flex flex-col divide-y divide-white/5">
                    {support.sources
                      .filter((source) =>
                        ["opensky", "open-meteo", "bmkg"].includes(source.id)
                      )
                      .map((source) => (
                        <li
                          key={source.id}
                          className="flex items-center justify-between gap-2 py-1"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 text-[10px]">
                            <StatusDot ok={source.ok} />
                            <span className="truncate">{source.name}</span>
                          </span>
                          <span className="shrink-0 text-[9px] text-muted-foreground tabular-nums">
                            {source.itemCount} item
                          </span>
                        </li>
                      ))}
                  </ul>
                  <p className="mt-1 flex items-center gap-1.5 text-[9px] text-muted-foreground">
                    <CloudSun className="size-3" />
                    {support.summary.aircraft} pesawat ·{" "}
                    {support.summary.earthquakes} gempa ·{" "}
                    {support.summary.headlines} berita live
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground">
              <a
                href="/dashboard"
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                ← Peta live
              </a>
              <a
                href="/dashboard/audit"
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                Jejak audit
              </a>
              <a
                href="/dashboard/pengaturan"
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                Pengaturan sumber
              </a>
            </div>
          </div>
        </div>

        <p className="flex items-center gap-1.5 border-t border-white/10 pt-3 text-[9px] leading-relaxed text-muted-foreground">
          <RefreshCw className={`size-3 ${refreshing ? "animate-spin" : ""}`} />
          Kuotasi TradingView dapat tertunda 10–15 menit sesuai bursa. Data
          makro adalah tahunan. Kripto dan valas mengikuti jadwal sumber
          masing-masing. Tidak ada angka yang diisi manual.
        </p>
      </div>
    </div>
  )
}
