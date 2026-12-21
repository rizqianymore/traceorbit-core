import { Change, KEY_LABELS, quoteValue } from "~/components/dashboard/economy-format"
import type { MarketQuote } from "~/lib/economy-types"

export function KeyQuotes({ quotes }: { quotes: MarketQuote[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
      {quotes.map((quote) => (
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
  )
}
