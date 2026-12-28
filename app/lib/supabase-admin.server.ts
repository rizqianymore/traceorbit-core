import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import { loadServerEnv } from "~/lib/env.server"

/**
 * Klien Supabase dengan service role. HANYA untuk job server (cron/seed),
 * tidak pernah boleh dipakai pada jalur request user.
 */
export function createSupabaseAdmin(): SupabaseClient | null {
  loadServerEnv()
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const key =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null

  return createClient(url.replace(/\/+$/, ""), key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-application-name": "traceorbit-cron" } },
  })
}

export function isSupabaseAdminConfigured() {
  return createSupabaseAdmin() !== null
}
