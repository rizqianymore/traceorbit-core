import type { Route } from "./+types/api.feedback"
import { logError } from "~/lib/logger.server"
import { readOnlyDenial } from "~/lib/roles.server"
import { appendAudit } from "~/lib/audit-store.server"
import { feedbackRequestSchema, issueMessage } from "~/lib/api-schemas"
import {
  appendFeedback,
  readFeedback,
  summarizeFeedback,
} from "~/lib/feedback-store.server"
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
    "feedback-read",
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

  const context = storeContext(resolved)
  const entries = await readFeedback(limit, context)
  return withAuthHeaders(
    Response.json(
      { entries, stats: summarizeFeedback(entries) },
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
    "feedback-write",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const parsed = await readJsonBody<unknown>(request, 32_768)
  if (parsed.error) {
    return withAuthHeaders(parsed.error, resolved.headers)
  }

  const validated = feedbackRequestSchema.safeParse(parsed.data)
  if (!validated.success) {
    return withAuthHeaders(
      Response.json(
        { error: issueMessage(validated.error) },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const { verdict, reply } = validated.data
  const question = validated.data.question.trim().slice(0, 1000)
  const correction = validated.data.correction.trim().slice(0, 1000)

  const context = storeContext(resolved)

  const entry = await appendFeedback(
    {
      actor: resolveActor(resolved),
      verdict,
      question,
      reply,
      correction,
    },
    context
  )
  try {
    await appendAudit(
      {
        actor: entry.actor,
        kind: "human",
        action:
          verdict === "up"
            ? "Menilai jawaban AI akurat"
            : "Menandai jawaban AI perlu koreksi",
        detail: `Pertanyaan: ${entry.question.slice(0, 300)}${
          entry.correction ? `\nKoreksi: ${entry.correction}` : ""
        }`,
      },
      context
    )
  } catch (error) {
    logError("feedback_audit_write_failed", error)
  }
  return withAuthHeaders(
    Response.json(
      { entry },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    ),
    resolved.headers
  )
}
