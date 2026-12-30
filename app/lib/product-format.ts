const marketValueFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
})

const signedFormatterCache = new Map<number, Intl.NumberFormat>()
const dateWibFormatterCache = new Map<string, Intl.DateTimeFormat>()
const timeWibFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

export function formatMarketValue(value: number) {
  if (!Number.isFinite(value)) return "—"
  return marketValueFormatter.format(value)
}

export function formatSigned(value: number, digits = 2) {
  if (!Number.isFinite(value)) return "—"
  let formatter = signedFormatterCache.get(digits)
  if (!formatter) {
    formatter = new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: "exceptZero",
    })
    signedFormatterCache.set(digits, formatter)
  }
  return formatter.format(value)
}

export function formatPercent(value: number) {
  if (!Number.isFinite(value)) return "—"
  return `${formatSigned(value, 2)}%`
}

export function formatDateWib(
  value: string,
  options: Intl.DateTimeFormatOptions = {}
) {
  const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value)
  if (Number.isNaN(date.getTime())) return value
  const key = JSON.stringify(
    Object.keys(options)
      .sort()
      .map((k) => [k, options[k as keyof Intl.DateTimeFormatOptions]])
  )
  let formatter = dateWibFormatterCache.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      ...options,
    })
    dateWibFormatterCache.set(key, formatter)
  }
  return formatter.format(date)
}

export function formatTimeWib(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return timeWibFormatter.format(date)
}
