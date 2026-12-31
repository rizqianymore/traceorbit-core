import type { Route } from "./+types/api.history"

import { issueMessage, uuidParamSchema } from "~/lib/api-schemas"
import { logError } from "~/lib/logger.server"
import { readOnlyDenial } from "~/lib/roles.server"

import {
  isMissingTableError,
  requireApiUser,
  resolveUser,
  withAuthHeaders,
} from "~/lib/supabase.server"
import {
  checkRateLimitAsync,
  rateLimitResponse,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const limit = await checkRateLimitAsync(
    resolved,
    request,
    "history",
    60,
    60_000
  )
  if (!limit.allowed) {
    return withAuthHeaders(rateLimitResponse(limit), resolved.headers)
  }

  if (!resolved.configured) {
    return withAuthHeaders(
      Response.json({ configured: false, items: [] }),
      resolved.headers
    )
  }

  if (!resolved.supabase || !resolved.user) {
    return withAuthHeaders(
      Response.json({ configured: true, items: [] }),
      resolved.headers
    )
  }

  const url = new URL(request.url)
  const limitParam = Number.parseInt(url.searchParams.get("limit") ?? "", 10)
  const offsetParam = Number.parseInt(url.searchParams.get("offset") ?? "", 10)
  const take = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 100)
    : 20
  const skip = Number.isFinite(offsetParam) ? Math.max(offsetParam, 0) : 0

  const { data, error } = await resolved.supabase
    .from("analysis_history")
    .select(
      "id, prompt, reply, focus_id, overlays, connection_map, recommendations, created_at"
    )
    .eq("user_id", resolved.user.id)
    .order("created_at", { ascending: false })
    .range(skip, skip + take - 1)

  if (error) {
    if (isMissingTableError(error)) {
      return withAuthHeaders(
        Response.json({ configured: true, schemaReady: false, items: [] }),
        resolved.headers
      )
    }
    logError("history_read_failed", new Error(error.message))
    return withAuthHeaders(
      Response.json(
        { error: "Gagal membaca riwayat analisis." },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  return withAuthHeaders(
    Response.json(
      { configured: true, schemaReady: true, items: data ?? [] },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "DELETE") {
    return Response.json({ error: "Method not allowed" }, { status: 405 })
  }

  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) return withAuthHeaders(crossOrigin, resolved.headers)

  const roleDenied = await readOnlyDenial(resolved)
  if (roleDenied) return roleDenied

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "history-write",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  if (!resolved.configured) {
    return withAuthHeaders(
      Response.json(
        { error: "Supabase belum dikonfigurasi." },
        { status: 503 }
      ),
      resolved.headers
    )
  }

  if (!resolved.supabase || !resolved.user) {
    return withAuthHeaders(
      Response.json({ error: "Sesi tidak valid." }, { status: 401 }),
      resolved.headers
    )
  }

  const url = new URL(request.url)
  const rawId = url.searchParams.get("id")?.trim()
  if (!rawId) {
    return withAuthHeaders(
      Response.json({ error: "Parameter id wajib diisi." }, { status: 400 }),
      resolved.headers
    )
  }

  const parsedId = uuidParamSchema.safeParse(rawId)
  if (!parsedId.success) {
    return withAuthHeaders(
      Response.json(
        { error: issueMessage(parsedId.error) },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const { data: deleted, error } = await resolved.supabase
    .from("analysis_history")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", resolved.user.id)
    .select("id")

  if (error) {
    logError("history_delete_failed", new Error(error.message), {
      id: parsedId.data,
    })
    return withAuthHeaders(
      Response.json({ error: "Gagal menghapus riwayat." }, { status: 500 }),
      resolved.headers
    )
  }

  if (!deleted || deleted.length === 0) {
    return withAuthHeaders(
      Response.json(
        { error: "Riwayat tidak ditemukan." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  return withAuthHeaders(
    Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }),
    resolved.headers
  )
}
