import { createServerClient } from "@supabase/ssr"
import type { SupabaseClient, User } from "@supabase/supabase-js"

import { localStore, type StoreContext } from "~/lib/audit-store.server"
import { loadServerEnv } from "~/lib/env.server"

export type SupabaseServer = {
  supabase: SupabaseClient
  headers: Headers
}

type CookieToSet = {
  name: string
  value: string
  options?: Record<string, unknown>
}

function readConfig(): { url: string; key: string } | null {
  loadServerEnv()
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  return { url: url.replace(/\/+$/, ""), key }
}

export function isSupabaseConfigured() {
  return readConfig() !== null
}

export function isProductionMode() {
  return process.env.NODE_ENV === "production"
}

export async function supabaseAuthReachable() {
  const config = readConfig()
  if (!config) return false
  try {
    const response = await fetch(`${config.url}/auth/v1/health`, {
      headers: { apikey: config.key },
      signal: AbortSignal.timeout(5_000),
    })
    return response.ok
  } catch {
    return false
  }
}

export function supabaseProjectUrl() {
  return readConfig()?.url ?? null
}

function readCookies(header: string | null) {
  if (!header) return [] as { name: string; value: string }[]
  return header
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const index = part.indexOf("=")
      const name = index >= 0 ? part.slice(0, index) : part
      const value = index >= 0 ? part.slice(index + 1) : ""
      return { name, value }
    })
}

const COOKIE_ATTRIBUTES: Record<string, string> = {
  path: "Path",
  expires: "Expires",
  domain: "Domain",
  maxAge: "Max-Age",
  secure: "Secure",
  httpOnly: "HttpOnly",
  sameSite: "SameSite",
  partitioned: "Partitioned",
  priority: "Priority",
}

function writeCookie(cookie: CookieToSet) {
  const pairs = [`${cookie.name}=${cookie.value}`]
  for (const [key, raw] of Object.entries(cookie.options ?? {})) {
    if (raw === undefined || raw === null || raw === false) continue
    const attribute = COOKIE_ATTRIBUTES[key] ?? key
    if (raw === true) {
      pairs.push(attribute)
      continue
    }
    const value = raw instanceof Date ? raw.toUTCString() : String(raw)
    pairs.push(`${attribute}=${value}`)
  }
  return pairs.join("; ")
}

export function createSupabaseServer(request: Request): SupabaseServer | null {
  const config = readConfig()
  if (!config) return null

  const headers = new Headers()

  const secure =
    new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"

  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure,
    },
    cookies: {
      getAll: () => readCookies(request.headers.get("Cookie")),
      setAll: (cookiesToSet: CookieToSet[]) => {
        for (const cookie of cookiesToSet) {
          headers.append("Set-Cookie", writeCookie(cookie))
        }
        headers.set(
          "Cache-Control",
          "private, no-cache, no-store, must-revalidate"
        )
        headers.set("Pragma", "no-cache")
        headers.set("Expires", "0")
      },
    },
  })

  return { supabase, headers }
}

export type ResolvedUser = {
  user: User | null
  supabase: SupabaseClient | null
  headers: Headers
  configured: boolean
}

const resolvedCache = new WeakMap<Request, Promise<ResolvedUser>>()

export function resolveUser(request: Request): Promise<ResolvedUser> {
  const cached = resolvedCache.get(request)
  if (cached) return cached
  const pending = loadUser(request)
  resolvedCache.set(request, pending)
  return pending
}

async function loadUser(request: Request): Promise<ResolvedUser> {
  const client = createSupabaseServer(request)
  if (!client) {
    return {
      user: null,
      supabase: null,
      headers: new Headers(),
      configured: false,
    }
  }

  const { data, error } = await client.supabase.auth.getUser()
  if (error) {
    return {
      user: null,
      supabase: null,
      headers: client.headers,
      configured: true,
    }
  }
  const user = data.user ?? null
  return {
    user,
    supabase: user ? client.supabase : null,
    headers: client.headers,
    configured: true,
  }
}

export function storeContext(resolved: ResolvedUser): StoreContext {
  if (!resolved.user) return localStore
  return { supabase: resolved.supabase, userId: resolved.user.id }
}

export function withAuthHeaders(response: Response, headers: Headers) {
  for (const [key, value] of headers.entries()) {
    if (key.toLowerCase() === "set-cookie") {
      response.headers.append(key, value)
    } else {
      response.headers.set(key, value)
    }
  }
  return response
}

export function resolveActor(resolved: ResolvedUser, fallback?: string) {
  if (resolved.user) {
    return resolved.user.email ?? "Analis"
  }
  return fallback?.trim() || "Analis"
}

export function requireApiUser(resolved: ResolvedUser): Response | null {
  if (!resolved.configured) {
    if (!isProductionMode()) return null
    return Response.json(
      { error: "Layanan autentikasi belum dikonfigurasi di server." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }
  if (resolved.user) return null
  return withAuthHeaders(
    Response.json(
      { error: "Sesi tidak valid. Masuk ulang." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    ),
    resolved.headers
  )
}

const SCHEMA_TABLES = [
  "profiles",
  "audit_logs",
  "agent_feedback",
  "analysis_history",
] as const

export type SchemaStatus = {
  checked: boolean
  missing: string[]
}

export function isMissingTableError(
  error: {
    code?: string
    message?: string
  } | null
) {
  if (!error) return false
  if (error.code === "42P01" || error.code === "PGRST205") return true
  return /42P01|PGRST205|could not find the table|does not exist/i.test(
    error.message ?? ""
  )
}

const tableCache = new Map<string, { at: number; ok: boolean }>()
const TABLE_CACHE_TTL_MS = 30_000

export async function hasTable(
  resolved: ResolvedUser,
  table: (typeof SCHEMA_TABLES)[number]
): Promise<boolean> {
  if (!resolved.configured || !resolved.supabase) return false
  const cacheKey = `${supabaseProjectUrl() ?? "default"}:${table}`
  const hit = tableCache.get(cacheKey)
  if (hit && Date.now() - hit.at < TABLE_CACHE_TTL_MS) return hit.ok

  const { error } = await resolved.supabase
    .from(table)
    .select("id", { head: true, count: "exact" })
  const ok = !isMissingTableError(error)
  tableCache.set(cacheKey, { at: Date.now(), ok })
  return ok
}

export async function checkSchema(
  resolved: ResolvedUser
): Promise<SchemaStatus> {
  if (!resolved.configured || !resolved.supabase) {
    return { checked: false, missing: [] }
  }

  const results = await Promise.all(
    SCHEMA_TABLES.map(async (table) => ({
      table,
      ok: await hasTable(resolved, table),
    }))
  )

  return {
    checked: true,
    missing: results.filter((item) => !item.ok).map((item) => item.table),
  }
}
