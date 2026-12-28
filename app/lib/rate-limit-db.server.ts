import type { SupabaseClient } from "@supabase/supabase-js"

import { logError } from "~/lib/logger.server"
import type { RateLimitResult } from "~/lib/rate-limit.server"

let warnedMissingFunction = false
let warnedFailure = false

type RpcResult = {
  allowed?: unknown
  remaining?: unknown
  retry_after_seconds?: unknown
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/**
 * Rate limit terdistribusi lewat Postgres (fungsi `hit_rate_limit`).
 * Mengembalikan null bila tabel/fungsi belum ada atau RPC gagal, sehingga
 * pemanggil bisa jatuh ke rate limit in-memory.
 */
export async function hitRateLimitDb(
  supabase: SupabaseClient,
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult | null> {
  const seconds = Math.max(1, Math.round(windowMs / 1000))
  const { data, error } = await supabase.rpc("hit_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: seconds,
  })

  if (error) {
    const missing = /PGRST202|function.*not found|does not exist|42P01/i.test(
      `${error.code ?? ""} ${error.message ?? ""}`
    )
    if (missing && !warnedMissingFunction) {
      warnedMissingFunction = true
      logError("rate_limit_db_missing", new Error(error.message), {
        hint: "Jalankan supabase/schema.sql atau migrasi 0002_rate_limit.sql.",
      })
    } else if (!missing && !warnedFailure) {
      warnedFailure = true
      logError("rate_limit_db_failed", new Error(error.message))
    }
    return null
  }

  const row = (Array.isArray(data) ? data[0] : data) as RpcResult | null
  if (!row || typeof row.allowed !== "boolean") return null

  return {
    allowed: row.allowed,
    remaining: Math.max(0, toNumber(row.remaining)),
    retryAfterSeconds: Math.max(0, toNumber(row.retry_after_seconds)),
  }
}
