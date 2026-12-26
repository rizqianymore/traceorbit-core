import type { SupabaseClient } from "@supabase/supabase-js"

export const RETENTION_HOURS = 24
export const RETENTION_MS = RETENTION_HOURS * 3_600_000

const CLEANUP_INTERVAL_MS = 60 * 60_000

let lastCleanupAt = 0
let cleanupInflight: Promise<void> | null = null

export function isExpiredAt(
  iso: string,
  now = Date.now(),
  retentionMs = RETENTION_MS
) {
  const at = Date.parse(iso)
  if (!Number.isFinite(at)) return false
  return now - at > retentionMs
}

export function pruneExpiredEntries<T extends { at: string }>(
  entries: T[],
  now = Date.now()
) {
  const cutoff = now - RETENTION_MS
  return entries.filter((entry) => {
    const at = Date.parse(entry.at)
    if (!Number.isFinite(at)) return true
    return at >= cutoff
  })
}

async function runSupabaseCleanup(supabase: SupabaseClient) {
  const { error } = await supabase.rpc("cleanup_expired_data")
  if (!error) return
  if (!/PGRST202|function.*not found|does not exist/i.test(error.message)) {
    throw new Error(error.message)
  }

  const cutoff = new Date(Date.now() - RETENTION_MS).toISOString()
  const results = await Promise.all([
    supabase.from("audit_logs").delete().lt("created_at", cutoff),
    supabase.from("agent_feedback").delete().lt("created_at", cutoff),
    supabase.from("analysis_history").delete().lt("created_at", cutoff),
  ])
  for (const result of results) {
    if (result.error) {
      console.error(
        "[retention] gagal membersihkan data:",
        result.error.message
      )
    }
  }
}

export function maybeCleanupExpired(context: {
  supabase: SupabaseClient | null
}) {
  if (!context.supabase) return
  const now = Date.now()
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return
  if (cleanupInflight) return
  lastCleanupAt = now
  cleanupInflight = runSupabaseCleanup(context.supabase)
    .catch((error) => {
      console.error(
        "[retention] pembersihan otomatis gagal:",
        error instanceof Error ? error.message : String(error)
      )
    })
    .finally(() => {
      cleanupInflight = null
    })
}
