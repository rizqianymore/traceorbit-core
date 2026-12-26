import type { Route } from "./+types/api.audit"
import { appendAudit, readAudit } from "~/lib/audit-store.server"
import {
  checkRateLimit,
  rateLimitResponse,
  readJsonBody,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"
import {
  requireApiUser,
  resolveActor,
  resolveUser,
  storeContext,
  withAuthHeaders,
} from "~/lib/supabase.server"

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const rate = checkRateLimit(
    request,
    resolved.user?.id ?? null,
    "audit-read",
    120,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const url = new URL(request.url)
  const limitParam = Number.parseInt(url.searchParams.get("limit") ?? "", 10)
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 200)
    : 100

  const entries = await readAudit(limit, storeContext(resolved))
  return withAuthHeaders(
    Response.json(
      { entries },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: { "Cache-Control": "no-store" } }
    )
  }

  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) return withAuthHeaders(crossOrigin, resolved.headers)

  const rate = checkRateLimit(
    request,
    resolved.user?.id ?? null,
    "audit-write",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const parsed = await readJsonBody<{
    actor?: unknown
    kind?: unknown
    action?: unknown
    detail?: unknown
  }>(request, 16_384)
  if (parsed.error) {
    return withAuthHeaders(parsed.error, resolved.headers)
  }
  const body = parsed.data

  const actionText = typeof body.action === "string" ? body.action.trim() : ""
  if (!actionText) {
    return withAuthHeaders(
      Response.json(
        { error: "Aksi wajib diisi" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }
  if (actionText.length > 160) {
    return withAuthHeaders(
      Response.json(
        { error: "Aksi maksimal 160 karakter" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const detail =
    typeof body.detail === "string" ? body.detail.trim().slice(0, 1200) : ""

  const entry = await appendAudit(
    {
      actor: resolveActor(resolved),
      kind: "human",
      action: actionText,
      detail,
    },
    storeContext(resolved)
  )

  return withAuthHeaders(
    Response.json(
      { entry },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    ),
    resolved.headers
  )
}
