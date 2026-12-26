import type { Route } from "./+types/api.feedback"
import { appendAudit } from "~/lib/audit-store.server"
import {
  appendFeedback,
  readFeedback,
  summarizeFeedback,
  type FeedbackVerdict,
} from "~/lib/feedback-store.server"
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

  const rate = checkRateLimit(
    request,
    resolved.user?.id ?? null,
    "feedback-write",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const parsed = await readJsonBody<{
    verdict?: unknown
    question?: unknown
    reply?: unknown
    correction?: unknown
    actor?: unknown
  }>(request, 32_768)
  if (parsed.error) {
    return withAuthHeaders(parsed.error, resolved.headers)
  }
  const body = parsed.data

  const verdict: FeedbackVerdict | null =
    body.verdict === "up" || body.verdict === "down" ? body.verdict : null
  if (!verdict) {
    return withAuthHeaders(
      Response.json(
        { error: "Verdict harus up atau down" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const reply = typeof body.reply === "string" ? body.reply.trim() : ""
  if (!reply) {
    return withAuthHeaders(
      Response.json(
        { error: "Teks jawaban wajib diisi" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }
  if (reply.length > 20_000) {
    return withAuthHeaders(
      Response.json(
        { error: "Teks jawaban terlalu panjang" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const question =
    typeof body.question === "string" ? body.question.trim().slice(0, 1000) : ""
  const correction =
    typeof body.correction === "string"
      ? body.correction.trim().slice(0, 1000)
      : ""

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
    console.error("[feedback] gagal menulis audit:", error)
  }
  return withAuthHeaders(
    Response.json(
      { entry },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    ),
    resolved.headers
  )
}
