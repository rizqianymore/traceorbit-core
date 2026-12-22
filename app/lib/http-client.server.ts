/**
 * Klien HTTP bersama untuk semua sumber live.
 *
 * Aturan yang diterapkan:
 * - User-Agent deskriptif (bukan meniru browser) yang bisa dioverride via env.
 * - Header Accept sesuai jenis konten dan header bahasa Indonesia.
 * - Retry eksponensial + jitter untuk error jaringan, 429, dan 5xx.
 * - Menghormati header Retry-After (dibatasi agar tidak menggantung request).
 * - Jarak minimum antar-request per host untuk API yang membatasi laju.
 * - Cache TTL + deduplikasi request yang sedang berjalan.
 */

export const APP_USER_AGENT =
  process.env.HTTP_USER_AGENT?.trim() ||
  "TraceOrbit/1.0 (situational dashboard; live public feeds; +https://traceorbit.id)"

const DEFAULT_TIMEOUT_MS = 12_000
const MAX_RETRY_AFTER_MS = 8_000
const MAX_ATTEMPTS = 3

const hostLastRequestAt = new Map<string, number>()
const hostChains = new Map<string, Promise<unknown>>()
const hostMinIntervalMs = new Map<string, number>()

/** Atur jarak minimum antar-request untuk host tertentu (mis. API berkuota). */
export function setHostMinInterval(host: string, intervalMs: number) {
  hostMinIntervalMs.set(host.toLowerCase(), intervalMs)
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function hostOf(url: string) {
  try {
    return new URL(url).host.toLowerCase()
  } catch {
    return url
  }
}

function withHostSlot<T>(url: string, run: () => Promise<T>): Promise<T> {
  const host = hostOf(url)
  const minInterval = hostMinIntervalMs.get(host) ?? 0
  if (minInterval <= 0) return run()

  const previous = hostChains.get(host) ?? Promise.resolve()
  const next = previous.catch(() => undefined).then(async () => {
    const last = hostLastRequestAt.get(host) ?? 0
    const wait = last + minInterval - Date.now()
    if (wait > 0) await sleep(wait)
    hostLastRequestAt.set(host, Date.now())
    return run()
  })
  hostChains.set(
    host,
    next.catch(() => undefined)
  )
  return next
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, MAX_RETRY_AFTER_MS)
  }
  const date = Date.parse(value)
  if (Number.isNaN(date)) return null
  return Math.min(Math.max(date - Date.now(), 0), MAX_RETRY_AFTER_MS)
}

function isRetryableStatus(status: number) {
  return status === 408 || status === 425 || status === 429 || status >= 500
}

export class HttpError extends Error {
  status: number
  url: string
  retryAfterMs: number | null

  constructor(status: number, url: string, retryAfterMs: number | null = null) {
    const host = hostOf(url)
    super(
      status === 429
        ? `HTTP 429 (rate limit) dari ${host}`
        : `HTTP ${status} dari ${host}`
    )
    this.name = "HttpError"
    this.status = status
    this.url = url
    this.retryAfterMs = retryAfterMs
  }
}

export type HttpGetOptions = {
  /** Nilai header Accept; default JSON/XML. */
  accept?: string
  headers?: Record<string, string>
  timeoutMs?: number
  attempts?: number
  /** Timpa User-Agent default (jarang diperlukan). */
  userAgent?: string
}

async function requestOnce(url: string, options: HttpGetOptions) {
  const {
    accept = "application/json, application/rss+xml, application/xml, text/xml, */*",
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    userAgent = APP_USER_AGENT,
  } = options

  const response = await fetch(url, {
    method: "GET",
    redirect: "follow",
    headers: {
      "User-Agent": userAgent,
      Accept: accept,
      "Accept-Language": "id-ID,id;q=0.9,en;q=0.7",
      ...(headers ?? {}),
    },
    signal: AbortSignal.timeout(timeoutMs),
  })

  if (!response.ok) {
    throw new HttpError(
      response.status,
      url,
      parseRetryAfter(response.headers.get("retry-after"))
    )
  }
  return response
}

/**
 * GET dengan retry bertahap. Melempar HttpError/Error jika semua percobaan gagal.
 */
export async function httpGet(
  url: string,
  options: HttpGetOptions = {}
): Promise<Response> {
  const attempts = Math.max(1, options.attempts ?? MAX_ATTEMPTS)
  let lastError: unknown = null

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await withHostSlot(url, () => requestOnce(url, options))
    } catch (error) {
      lastError = error
      if (attempt >= attempts - 1) break

      let delayMs: number
      if (error instanceof HttpError) {
        if (!isRetryableStatus(error.status)) break
        delayMs =
          error.retryAfterMs ??
          Math.min(500 * 2 ** attempt + Math.random() * 250, MAX_RETRY_AFTER_MS)
        if (error.status === 429 && error.retryAfterMs === null) {
          // Tanpa Retry-After, beri jeda lebih panjang sebelum mencoba lagi.
          delayMs = Math.min(1500 * 2 ** attempt, MAX_RETRY_AFTER_MS)
        }
      } else {
        delayMs = Math.min(400 * 2 ** attempt + Math.random() * 250, 3_000)
      }
      await sleep(delayMs)
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Permintaan gagal")
}

export async function fetchJson<T>(
  url: string,
  options: HttpGetOptions = {}
): Promise<T> {
  const response = await httpGet(url, {
    ...options,
    accept: options.accept ?? "application/json",
  })
  return (await response.json()) as T
}

export async function fetchText(
  url: string,
  options: HttpGetOptions = {}
): Promise<string> {
  const response = await httpGet(url, options)
  return await response.text()
}

/** Cache TTL sederhana dengan deduplikasi request yang sedang berjalan. */
export class TtlCache<T> {
  private entries = new Map<string, { value: T; at: number }>()
  private inflight = new Map<string, Promise<T>>()

  constructor(private readonly ttlMs: number) {}

  async get(key: string, loader: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key)
    if (hit && Date.now() - hit.at < this.ttlMs) return hit.value

    const running = this.inflight.get(key)
    if (running) return running

    const promise = loader()
      .then((value) => {
        this.entries.set(key, { value, at: Date.now() })
        return value
      })
      .finally(() => {
        this.inflight.delete(key)
      })
    this.inflight.set(key, promise)
    return promise
  }
}

export function describeHttpError(error: unknown): string {
  if (error instanceof HttpError) return error.message
  if (error instanceof Error) {
    const cause = (error as { cause?: { code?: string; message?: string } })
      .cause
    const detail = cause?.code ?? cause?.message
    return detail ? `${error.message} (${detail})` : error.message
  }
  return String(error)
}
