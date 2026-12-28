export type FilterableItem = {
  id?: string
  title?: string
  summary?: string
  category?: string
  severity?: string
}

export type SignalFilterConfig = {
  keywords?: string[]
  categories?: string[]
  severities?: string[]
  limit?: number
}

export type FilterResult<T> = {
  items: T[]
  rejected: Array<{ index: number; reason: string }>
}

export function filterSignals<T extends FilterableItem>(
  input: T[],
  config: SignalFilterConfig = {}
): FilterResult<T> {
  const keywords = (config.keywords ?? [])
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean)
  const categories = new Set(
    (config.categories ?? []).map((c) => c.trim().toLowerCase()).filter(Boolean)
  )
  const severities = new Set(
    (config.severities ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean)
  )
  const limit =
    typeof config.limit === "number" && config.limit > 0
      ? Math.floor(config.limit)
      : undefined

  const items: T[] = []
  const rejected: Array<{ index: number; reason: string }> = []

  for (let i = 0; i < input.length; i += 1) {
    const item = input[i]
    if (!item || typeof item !== "object") {
      rejected.push({ index: i, reason: "invalid_item" })
      continue
    }

    if (categories.size > 0) {
      const cat = String(item.category ?? "").toLowerCase()
      if (!categories.has(cat)) {
        rejected.push({ index: i, reason: `category_mismatch:${cat || "empty"}` })
        continue
      }
    }

    if (severities.size > 0) {
      const sev = String(item.severity ?? "").toLowerCase()
      if (!severities.has(sev)) {
        rejected.push({ index: i, reason: `severity_mismatch:${sev || "empty"}` })
        continue
      }
    }

    if (keywords.length > 0) {
      const haystack = `${item.title ?? ""} ${item.summary ?? ""}`.toLowerCase()
      const matched = keywords.some((kw) => haystack.includes(kw))
      if (!matched) {
        rejected.push({ index: i, reason: "keyword_mismatch" })
        continue
      }
    }

    items.push(item)
    if (limit !== undefined && items.length >= limit) break
  }

  return { items, rejected }
}
