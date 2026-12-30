import { memo } from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"

import {
  formatCompact,
  formatNumber,
  formatPercent,
  type MacroIndicator,
  type MarketQuote,
} from "~/lib/economy-types"

export const KEY_LABELS: Record<string, string> = {
  "IDX:COMPOSITE": "IHSG",
  "SP:SPX": "S&P 500",
  "FX_IDC:USDIDR": "USD/IDR",
  "TVC:ID10Y": "SUN 10Y",
  "COMEX:GC1!": "Emas",
  "ICEEUR:BRN1!": "Brent",
  "BINANCE:BTCUSDT": "Bitcoin",
}

export const KEY_QUOTES = [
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

export function quoteValue(quote: MarketQuote) {
  if (quote.group === "valas") return formatNumber(quote.value, 0)
  if (quote.group === "obligasi") return `${formatNumber(quote.value, 2)}%`
  if (quote.value < 10) return formatNumber(quote.value, 3)
  return formatNumber(quote.value, 2)
}

export function macroValue(indicator: MacroIndicator) {
  if (indicator.unit === "%") {
    return `${formatNumber(indicator.value, indicator.decimals)}%`
  }
  if (indicator.unit === "USD") {
    return `US$${formatCompact(indicator.value)}`
  }
  return `${formatCompact(indicator.value)} ${indicator.unit}`
}

export const Change = memo(function Change({
  value,
  className = "",
}: {
  value: number | null
  className?: string
}) {
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-muted-foreground">—</span>
  }
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={`inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums ${changeColor(value)} ${className}`}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {formatPercent(value)}
    </span>
  )
})

export function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`size-1.5 shrink-0 rounded-full ${ok ? "bg-emerald-400" : "bg-red-400"}`}
    />
  )
}
