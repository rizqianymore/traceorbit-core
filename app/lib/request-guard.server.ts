import { createHash } from "node:crypto"

import {
  clientAddress,
  rateLimit,
  type RateLimitResult,
} from "~/lib/rate-limit.server"
import { hitRateLimitDb } from "~/lib/rate-limit-db.server"
import type { ResolvedUser } from "~/lib/supabase.server"

export function isSameOrigin(request: Request) {
  const url = new URL(request.url)
  const expected = new Set<string>([url.origin])
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
  const forwardedHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    ?.trim()
  if (forwardedHost) {
    if (forwardedProto) expected.add(`${forwardedProto}://${forwardedHost}`)
    expected.add(`https://${forwardedHost}`)
    expected.add(`${url.protocol}//${forwardedHost}`)
  }

  const origin = request.headers.get("origin")
  if (origin) {
    try {
      return expected.has(new URL(origin).origin)
    } catch {
      return false
    }
  }
  const referer = request.headers.get("referer")
  if (!referer) return true
  try {
    return expected.has(new URL(referer).origin)
  } catch {
    return false
  }
}

export function rejectCrossOrigin(request: Request): Response | null {
  if (isSameOrigin(request)) return null
  return Response.json(
    { error: "Permintaan lintas origin ditolak." },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  )
}

export type JsonBodyResult<T> =
  { data: T; error: null } | { data: null; error: Response }

export type FormDataResult =
  { data: FormData; error: null } | { data: null; error: Response }

function bodyError(message: string, status: number) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } }
  )
}

async function readBoundedBytes(
  request: Request,
  maxBytes: number
): Promise<
  { bytes: Uint8Array; error: null } | { bytes: null; error: Response }
> {
  const declaredHeader = request.headers.get("content-length")
  if (declaredHeader) {
    const declared = Number(declaredHeader)
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        bytes: null,
        error: bodyError("Body permintaan terlalu besar.", 413),
      }
    }
  }

  if (!request.body) {
    return { bytes: new Uint8Array(0), error: null }
  }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => {})
        return {
          bytes: null,
          error: bodyError("Body permintaan terlalu besar.", 413),
        }
      }
      chunks.push(value)
    }
  } catch {
    return {
      bytes: null,
      error: bodyError("Body permintaan tidak dapat dibaca.", 400),
    }
  }

  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return { bytes, error: null }
}

export async function readJsonBody<T>(
  request: Request,
  maxBytes = 32_768
): Promise<JsonBodyResult<T>> {
  const result = await readBoundedBytes(request, maxBytes)
  if (result.error) return { data: null, error: result.error }

  const text = new TextDecoder().decode(result.bytes)
  if (!text.trim()) return { data: {} as T, error: null }

  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase()
  if (
    contentType !== "application/json" &&
    !/^application\/[a-z0-9.+-]+\+json$/.test(contentType)
  ) {
    return {
      data: null,
      error: bodyError("Gunakan Content-Type application/json.", 415),
    }
  }

  try {
    return { data: JSON.parse(text) as T, error: null }
  } catch {
    return {
      data: null,
      error: bodyError("Format JSON tidak valid.", 400),
    }
  }
}

export async function readFormData(
  request: Request,
  maxBytes = 32_768
): Promise<FormDataResult> {
  const result = await readBoundedBytes(request, maxBytes)
  if (result.error) return { data: null, error: result.error }

  const contentType =
    request.headers.get("content-type") ?? "application/x-www-form-urlencoded"
  try {
    const body = result.bytes.buffer.slice(
      result.bytes.byteOffset,
      result.bytes.byteOffset + result.bytes.byteLength
    ) as ArrayBuffer
    const form = await new Response(body, {
      headers: { "content-type": contentType },
    }).formData()
    return { data: form, error: null }
  } catch {
    return {
      data: null,
      error: bodyError("Format form tidak valid.", 400),
    }
  }
}

export function rateLimitKey(
  request: Request,
  userId: string | null,
  scope: string
) {
  return userId
    ? `${scope}:user:${userId}`
    : `${scope}:ip:${clientAddress(request)}`
}

export function hasKnownClientAddress(request: Request) {
  return clientAddress(request) !== "unknown"
}

export function accountRateLimitKey(scope: string, identifier: string) {
  const digest = createHash("sha256")
    .update(identifier.trim().toLowerCase())
    .digest("hex")
    .slice(0, 24)
  return `${scope}:account:${digest}`
}

export function checkAccountRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  return rateLimit(accountRateLimitKey(scope, identifier), limit, windowMs)
}

export function checkRateLimit(
  request: Request,
  userId: string | null,
  scope: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  return rateLimit(rateLimitKey(request, userId, scope), limit, windowMs)
}

export async function checkRateLimitAsync(
  resolved: ResolvedUser,
  request: Request,
  scope: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const key = rateLimitKey(request, resolved.user?.id ?? null, scope)
  if (resolved.supabase) {
    const distributed = await hitRateLimitDb(
      resolved.supabase,
      key,
      limit,
      windowMs
    )
    if (distributed) return distributed
  }
  return rateLimit(key, limit, windowMs)
}

export function rateLimitResponse(result: RateLimitResult): Response {
  return Response.json(
    {
      error: `Terlalu banyak permintaan. Coba lagi dalam ${result.retryAfterSeconds} detik.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    }
  )
}
