import { log } from "~/lib/logger.server"
import {
  supabaseProjectUrl,
  withAuthHeaders,
  type ResolvedUser,
} from "~/lib/supabase.server"

export type MemberRole = "admin" | "analyst" | "viewer"

const ROLE_ORDER: Record<MemberRole, number> = {
  viewer: 1,
  analyst: 2,
  admin: 3,
}

const CACHE_TTL_MS = 30_000
const roleCache = new Map<string, { at: number; role: MemberRole }>()
let warnedProfileLookup = false

export function isMemberRole(value: unknown): value is MemberRole {
  return value === "admin" || value === "analyst" || value === "viewer"
}

export function roleRank(role: MemberRole) {
  return ROLE_ORDER[role]
}

export function canWrite(role: MemberRole) {
  return roleRank(role) >= ROLE_ORDER.analyst
}

export async function resolveRole(resolved: ResolvedUser): Promise<MemberRole> {
  if (!resolved.configured) return "admin"
  if (!resolved.user) return "viewer"
  if (!resolved.supabase) return "analyst"

  const userId = resolved.user.id
  const cacheKey = `${supabaseProjectUrl() ?? "default"}:${userId}`
  const hit = roleCache.get(cacheKey)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.role

  const { data, error } = await resolved.supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle()

  if (error) {
    if (!warnedProfileLookup) {
      warnedProfileLookup = true
      log("warn", "profile_role_lookup_failed", { message: error.message })
    }
    return "analyst"
  }

  const role = isMemberRole(data?.role) ? data.role : "analyst"
  roleCache.set(cacheKey, { at: Date.now(), role })
  return role
}

export function invalidateRoleCache(userId?: string) {
  if (!userId) {
    roleCache.clear()
    return
  }
  for (const key of roleCache.keys()) {
    if (key.endsWith(`:${userId}`)) roleCache.delete(key)
  }
}

export async function readOnlyDenial(
  resolved: ResolvedUser
): Promise<Response | null> {
  const role = await resolveRole(resolved)
  if (canWrite(role)) return null
  return withAuthHeaders(
    Response.json(
      { error: "Peran viewer hanya dapat membaca data." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    ),
    resolved.headers
  )
}
