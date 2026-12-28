import { DEMO_MARKET_DATES, DEMO_MARKET_VALUES } from "~/lib/demo-market"
import {
  MARKET_RANGES,
  type MarketInstrumentId,
  type MarketPoint,
  type MarketRangeId,
} from "~/lib/product-types"

export const DEMO_MARKET_END = DEMO_MARKET_DATES.at(-1) ?? ""

export function demoSeries(instrument: MarketInstrumentId): MarketPoint[] {
  const values = DEMO_MARKET_VALUES[instrument]
  return DEMO_MARKET_DATES.map((t, index) => ({ t, v: values[index] }))
}

/** Filter memakai tanggal terakhir dataset demo, bukan tanggal perangkat. */
export function demoRangePoints(
  instrument: MarketInstrumentId,
  rangeId: MarketRangeId
): MarketPoint[] {
  const range =
    MARKET_RANGES.find((item) => item.id === rangeId) ?? MARKET_RANGES[2]
  const all = demoSeries(instrument)
  const last = all.at(-1)
  if (!last) return []
  const cutoff = new Date(
    Date.parse(`${last.t}T00:00:00Z`) - range.days * 24 * 60 * 60_000
  )
    .toISOString()
    .slice(0, 10)
  return all.filter((point) => point.t >= cutoff)
}
