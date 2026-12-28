export const MARKET_INSTRUMENTS = [
  {
    id: "usd-idr",
    label: "USD/IDR",
    name: "Dolar AS / Rupiah",
    quote: "IDR",
  },
  {
    id: "eur-idr",
    label: "EUR/IDR",
    name: "Euro / Rupiah",
    quote: "IDR",
  },
  {
    id: "sgd-idr",
    label: "SGD/IDR",
    name: "Dolar Singapura / Rupiah",
    quote: "IDR",
  },
] as const

export type MarketInstrument = (typeof MARKET_INSTRUMENTS)[number]
export type MarketInstrumentId = MarketInstrument["id"]

export const MARKET_RANGES = [
  { id: "1b", label: "1B", days: 30 },
  { id: "3b", label: "3B", days: 90 },
  { id: "6b", label: "6B", days: 180 },
  { id: "1t", label: "1T", days: 365 },
] as const

export type MarketRange = (typeof MARKET_RANGES)[number]
export type MarketRangeId = MarketRange["id"]

export type MarketPoint = {
  /** Tanggal data simulasi (YYYY-MM-DD). */
  t: string
  v: number
}
