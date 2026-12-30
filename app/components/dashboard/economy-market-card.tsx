import { memo, useMemo } from "react"
import { LineChart } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Change, quoteValue } from "~/components/dashboard/economy-format"
import {
  marketGroupLabel,
  marketGroupOrder,
  quoteDelayLabel,
  type MarketGroup,
  type MarketQuote,
} from "~/lib/economy-types"

export const MarketCard = memo(function MarketCard({
  quotes,
  gainers,
  losers,
}: {
  quotes: MarketQuote[]
  gainers: number
  losers: number
}) {
  const grouped = useMemo(() => {
    const map = new Map<MarketGroup, MarketQuote[]>()
    for (const quote of quotes) {
      const list = map.get(quote.group)
      if (list) list.push(quote)
      else map.set(quote.group, [quote])
    }
    return map
  }, [quotes])

  return (
    <Card className="bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <LineChart className="size-4" />
          Pasar
        </CardTitle>
        <CardDescription className="text-xs">
          <span className="tabular-nums">
            {quotes.length} kuotasi · {gainers} naik · {losers} turun
          </span>{" "}
          · label keterlambatan mengikuti sumber
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {quotes.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Kuotasi pasar tidak tersedia saat ini.
          </p>
        ) : (
          marketGroupOrder.map((group) => {
            const rows = grouped.get(group)
            if (!rows || rows.length === 0) return null
            return (
              <div key={group} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium text-muted-foreground">
                    {marketGroupLabel[group]}
                  </h3>
                  <span className="text-[11px] text-muted-foreground/70 tabular-nums">
                    {rows.length} simbol
                  </span>
                </div>
                <div className="flex flex-col divide-y divide-white/5">
                  {rows.map((quote) => (
                    <MarketRow key={quote.id} quote={quote} />
                  ))}
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
})

const MarketRow = memo(function MarketRow({ quote }: { quote: MarketQuote }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(4.75rem,auto)] items-center gap-3 py-2">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <a
            href={quote.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-xs font-medium hover:underline"
          >
            {quote.symbol}
          </a>
          {quote.delaySeconds !== null && quote.delaySeconds > 0 ? (
            <span className="shrink-0 rounded bg-white/[0.05] px-1.5 py-0.5 text-[11px] leading-none text-muted-foreground">
              {quoteDelayLabel(quote.delaySeconds)}
            </span>
          ) : null}
        </span>
        <span className="truncate text-[11px] text-muted-foreground">
          {quote.name}
        </span>
      </div>
      <span className="whitespace-nowrap text-right text-xs font-medium tabular-nums">
        {quoteValue(quote)}
      </span>
      <Change value={quote.changePercent} className="justify-end text-xs" />
    </div>
  )
})
