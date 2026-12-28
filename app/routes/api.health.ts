import type { Route } from "./+types/api.health"

import { loadServerEnv } from "~/lib/env.server"
import { checkRateLimit, rateLimitResponse } from "~/lib/request-guard.server"
import { createSupabaseAdmin } from "~/lib/supabase-admin.server"
import {
  isProductionMode,
  isSupabaseConfigured,
  supabaseAuthReachable,
} from "~/lib/supabase.server"

// Endpoint publik: cache singkat supaya tidak jadi amplifier 5 query database
// per request.
const HEALTH_CACHE_MS = 30_000
let cached: { at: number; status: number; body: unknown } | null = null

async function checkTables(): Promise<{ checked: boolean; missing: string[] }> {
  const admin = createSupabaseAdmin()
  if (admin) {
    const tables = [
      "audit_logs",
      "agent_feedback",
      "analysis_history",
      "snapshots",
      "rate_limit_buckets",
    ] as const
    const missing: string[] = []
    await Promise.all(
      tables.map(async (table) => {
        const { error } = await admin
          .from(table)
          .select("id", { head: true, count: "exact" })
        if (
          error &&
          /PGRST205|42P01|could not find the table/i.test(error.message)
        ) {
          missing.push(table)
        }
      })
    )
    return { checked: true, missing: missing.sort() }
  }
  return { checked: false, missing: [] }
}

export async function loader({ request }: Route.LoaderArgs) {
  const limit = checkRateLimit(request, null, "health", 120, 60_000)
  if (!limit.allowed) return rateLimitResponse(limit)

  if (cached && Date.now() - cached.at < HEALTH_CACHE_MS) {
    return Response.json(cached.body, {
      status: cached.status,
      headers: { "Cache-Control": "no-store", "X-Health-Cache": "hit" },
    })
  }

  loadServerEnv()

  const supabaseConfigured = isSupabaseConfigured()
  const aiConfigured = Boolean(process.env.AI_API_KEY)
  const [supabaseReachable, tables] = await Promise.all([
    supabaseConfigured ? supabaseAuthReachable() : Promise.resolve(false),
    checkTables(),
  ])
  const cronConfigured = Boolean(process.env.CRON_SECRET?.trim())
  const adminConfigured = Boolean(
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const missingRequired = isProductionMode() && !supabaseConfigured
  const schemaBroken = tables.checked && tables.missing.length > 0
  const ok =
    !missingRequired &&
    !schemaBroken &&
    (!supabaseConfigured || supabaseReachable) &&
    aiConfigured

  const body = {
    status: ok ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    services: {
      supabase: {
        configured: supabaseConfigured,
        reachable: supabaseReachable,
        admin: adminConfigured,
        schema: tables,
      },
      ai: { configured: aiConfigured },
      cron: { configured: cronConfigured },
    },
  }
  const status = ok ? 200 : 503
  cached = { at: Date.now(), status, body }

  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}
