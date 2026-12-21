import { LineChart } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Change,
  quoteValue,
} from "~/components/dashboard/economy-format"
import {
  marketGroupLabel,
  marketGroupOrder,
  quoteDelayLabel,
  type MarketQuote,
} from "~/lib/economy-types"

export function MarketCard({
  quotes,
  gainers,
  losers,
}: {
  quotes: MarketQuote[]
  gainers: number
  losers: number
}) {
  return (
    <Card className="border-white/10 bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <LineChart className="size-4" />
          Pasar
        </CardTitle>
        <CardDescription className="text-xs">
          {quotes.length} kuotasi · {gainers} naik · {losers} turun · label
          keterlambatan mengikuti sumber
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {quotes.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Kuotasi pasar tidak tersedia saat ini.
          </p>
        ) : (
          marketGroupOrder.map((group) => {
            const rows = quotes.filter((quote) => quote.group === group)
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
}

function MarketRow({ quote }: { quote: MarketQuote }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_4.5rem] items-center gap-3 py-1.5">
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
          {quote.delaySeconds !== null && quote.delaySeconds > 0 ? (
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
  )
}
