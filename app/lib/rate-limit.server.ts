import { isIP } from "node:net"

type Bucket = {
  hits: number[]
}

const buckets = new Map<string, Bucket>()

const MAX_KEYS = 5_000

export type RateLimitResult = {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const bucket = buckets.get(key) ?? { hits: [] }

  bucket.hits = bucket.hits.filter((at) => now - at < windowMs)

  if (bucket.hits.length >= limit) {
    const oldest = bucket.hits[0]
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    )
    buckets.set(key, bucket)
    return { allowed: false, remaining: 0, retryAfterSeconds }
  }

  bucket.hits.push(now)
  buckets.set(key, bucket)

  if (buckets.size > MAX_KEYS) {
    for (const [bucketKey, value] of buckets) {
      if (value.hits.every((at) => now - at >= windowMs)) {
        buckets.delete(bucketKey)
      }
      if (buckets.size <= MAX_KEYS) break
    }
    if (buckets.size > MAX_KEYS) {
      const oldest = [...buckets.entries()]
        .sort((a, b) => (a[1].hits[0] ?? 0) - (b[1].hits[0] ?? 0))
        .slice(0, buckets.size - MAX_KEYS)
      for (const [bucketKey] of oldest) buckets.delete(bucketKey)
    }
  }

  return {
    allowed: true,
    remaining: limit - bucket.hits.length,
    retryAfterSeconds: 0,
  }
}

function trustProxy() {
  const raw = process.env.TRUST_PROXY?.trim().toLowerCase()
  return raw === "1" || raw === "true"
}

function normalizeIp(value: string | null | undefined) {
  if (!value) return null
  const candidate = value.trim()
  if (!candidate || candidate.length > 64) return null
  return isIP(candidate) ? candidate : null
}

export function clientAddress(request: Request) {
  if (trustProxy()) {
    const cf = normalizeIp(request.headers.get("cf-connecting-ip"))
    if (cf) return cf
    const real = normalizeIp(request.headers.get("x-real-ip"))
    if (real) return real
    const forwarded = request.headers.get("x-forwarded-for")
    if (forwarded) {
      const entries = forwarded.split(",")
      for (let index = entries.length - 1; index >= 0; index--) {
        const ip = normalizeIp(entries[index])
        if (ip) return ip
      }
    }
  }
  return "unknown"
}
