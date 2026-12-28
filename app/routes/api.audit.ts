import type { Route } from "./+types/api.audit"
import { readOnlyDenial } from "~/lib/roles.server"
import { appendAudit, readAudit } from "~/lib/audit-store.server"
import { auditRequestSchema, issueMessage } from "~/lib/api-schemas"
import {
  checkRateLimitAsync,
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

  const rate = await checkRateLimitAsync(
    resolved,
    request,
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

  const roleDenied = await readOnlyDenial(resolved)
  if (roleDenied) return roleDenied

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "audit-write",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const parsed = await readJsonBody<unknown>(request, 16_384)
  if (parsed.error) {
    return withAuthHeaders(parsed.error, resolved.headers)
  }

  const validated = auditRequestSchema.safeParse(parsed.data)
  if (!validated.success) {
    return withAuthHeaders(
      Response.json(
        { error: issueMessage(validated.error) },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const { action: actionText } = validated.data
  const detail = validated.data.detail.trim().slice(0, 1200)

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
