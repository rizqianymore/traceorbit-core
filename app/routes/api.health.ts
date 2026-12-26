import type { Route } from "./+types/api.health"

import { loadServerEnv } from "~/lib/env.server"
import {
  isProductionMode,
  isSupabaseConfigured,
  supabaseAuthReachable,
} from "~/lib/supabase.server"

export async function loader() {
  loadServerEnv()

  const supabaseConfigured = isSupabaseConfigured()
  const supabaseReachable = supabaseConfigured
    ? await supabaseAuthReachable()
    : false
  const aiConfigured = Boolean(process.env.AI_API_KEY)
  const missingRequired = isProductionMode() && !supabaseConfigured
  const ok =
    !missingRequired &&
    (!supabaseConfigured || supabaseReachable) &&
    aiConfigured

  return Response.json(
    {
      status: ok ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      services: {
        supabase: {
          configured: supabaseConfigured,
          reachable: supabaseReachable,
        },
        ai: {
          configured: aiConfigured,
        },
      },
    },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  )
}
