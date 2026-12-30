import { useCallback, useEffect, useMemo, useState } from "react"
import { useRevalidator } from "react-router"
import { RefreshCw } from "lucide-react"

import { useLiveStream } from "~/hooks/use-live-stream"

import { CryptoCard } from "~/components/dashboard/economy-crypto-card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { EconomyHeader } from "~/components/dashboard/economy-header"
import { KEY_QUOTES } from "~/components/dashboard/economy-format"
import { FxCard } from "~/components/dashboard/economy-fx-card"
import { KeyQuotes } from "~/components/dashboard/economy-key-quotes"
import { MacroCard } from "~/components/dashboard/economy-macro-card"
import { MarketCard } from "~/components/dashboard/economy-market-card"
import { NewsCard } from "~/components/dashboard/economy-news-card"
import { PeersCard } from "~/components/dashboard/economy-peers-card"
import { SourcesCard } from "~/components/dashboard/economy-sources-card"
import type { EconomySnapshot, MarketQuote } from "~/lib/economy-types"
import type { LiveSnapshot } from "~/lib/live-types"
import { EconomyRealtimeChart } from "./economy-realtime-chart"

export function EconomyDashboard({
  economy,
  support,
}: {
  economy: EconomySnapshot
  support: {
    summary: LiveSnapshot["summary"]
    sources: LiveSnapshot["sources"]
  }
}) {
  const revalidator = useRevalidator()
  const [snapshot, setSnapshot] = useState(economy)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const handleStreamSnapshot = useCallback((next: EconomySnapshot) => {
    setSnapshot(next)
  }, [])
  const { connected: streamConnected } = useLiveStream<EconomySnapshot>({
    kind: "economy",
    enabled: autoRefresh,
    onSnapshot: handleStreamSnapshot,
  })

  useEffect(() => {
    setSnapshot(economy)
  }, [economy])

  useEffect(() => {
    if (!autoRefresh || streamConnected) return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return
      if (revalidator.state === "idle") revalidator.revalidate()
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, revalidator, streamConnected])

  const refreshing = revalidator.state !== "idle"
  const refresh = useCallback(() => {
    if (revalidator.state === "idle") revalidator.revalidate()
  }, [revalidator])

  const toggleAuto = useCallback(() => {
    setAutoRefresh((value) => !value)
  }, [])

  const quotes = snapshot.quotes
  const { keyQuotes, usdIdrRate } = useMemo(() => {
    const byId = new Map<string, MarketQuote>()
    let rate: number | null = null
    for (const quote of quotes) {
      byId.set(quote.id, quote)
      if (quote.symbol === "USDIDR") rate = quote.value
    }
    const keys: MarketQuote[] = []
    for (const id of KEY_QUOTES) {
      const found = byId.get(id)
      if (found) keys.push(found)
    }
    return { keyQuotes: keys, usdIdrRate: rate }
  }, [quotes])

  return (
    <div className="h-svh overflow-y-auto bg-[#121212]">
      <div className="flex w-full flex-col gap-5 px-4 py-6 sm:px-6">
        <EconomyHeader
          generatedAt={snapshot.generatedAt}
          sourcesOnline={snapshot.summary.sourcesOnline}
          sourcesTotal={snapshot.summary.sourcesTotal}
          refreshing={refreshing}
          autoRefresh={autoRefresh}
          onRefresh={refresh}
          onToggleAuto={toggleAuto}
        />

        <KeyQuotes quotes={keyQuotes} />

        <Tabs defaultValue="pasar" className="flex flex-col gap-4">
          <TabsList className="w-full max-w-full overflow-x-auto sm:w-fit">
            <TabsTrigger value="pasar">Pasar & Grafik</TabsTrigger>
            <TabsTrigger value="makro">Makro & Valas</TabsTrigger>
            <TabsTrigger value="berita">Berita & Kripto</TabsTrigger>
            <TabsTrigger value="sumber">Sistem Data</TabsTrigger>
          </TabsList>

          <TabsContent value="pasar" className="flex flex-col gap-4">
            <EconomyRealtimeChart baseRate={usdIdrRate} />
            <MarketCard
              quotes={quotes}
              gainers={snapshot.summary.gainers}
              losers={snapshot.summary.losers}
            />
          </TabsContent>

          <TabsContent value="makro" className="grid gap-4 lg:grid-cols-3">
            <div className="flex flex-col gap-4 lg:col-span-2">
              <MacroCard indicators={snapshot.macro} />
              <PeersCard peers={snapshot.peers} />
            </div>
            <FxCard rates={snapshot.fx} date={snapshot.fxDate} />
          </TabsContent>

          <TabsContent value="berita" className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <NewsCard
                news={snapshot.news}
                newsSourcesOnline={snapshot.summary.newsSourcesOnline}
                newsSourcesTotal={snapshot.summary.newsSourcesTotal}
              />
            </div>
            <CryptoCard crypto={snapshot.crypto} />
          </TabsContent>

          <TabsContent value="sumber" className="flex flex-col gap-4">
            <SourcesCard sources={snapshot.sources} support={support} />
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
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
          </TabsContent>
        </Tabs>

        <p className="flex items-start gap-2 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-muted-foreground sm:items-center">
          <RefreshCw
            className={`mt-0.5 size-3 shrink-0 sm:mt-0 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>
            Kuotasi TradingView dapat tertunda 10–15 menit sesuai bursa. Data
            makro adalah tahunan. Kripto dan valas mengikuti jadwal sumber
            masing-masing. Tidak ada angka yang diisi manual.
          </span>
        </p>
      </div>
    </div>
  )
}
