import { memo } from "react"

import {
  Change,
  KEY_LABELS,
  quoteValue,
} from "~/components/dashboard/economy-format"
import type { MarketQuote } from "~/lib/economy-types"

export const KeyQuotes = memo(function KeyQuotes({
  quotes,
}: {
  quotes: MarketQuote[]
}) {
  if (quotes.length === 0) return null
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7">
      {quotes.map((quote) => (
        <div
          key={quote.id}
          className="flex min-w-0 flex-col gap-1 rounded-lg bg-white/[0.03] px-3 py-2.5 ring-1 ring-white/10"
        >
          <span className="truncate text-xs text-muted-foreground">
            {KEY_LABELS[quote.id] ?? quote.symbol}
          </span>
          <span className="truncate text-base font-semibold tabular-nums">
            {quoteValue(quote)}
          </span>
          <Change value={quote.changePercent} className="text-xs" />
        </div>
      ))}
    </div>
  )
})
