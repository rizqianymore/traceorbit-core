import type { Route } from "./+types/api.feedback"
import { appendAudit } from "~/lib/audit-store.server"
import {
  appendFeedback,
  readFeedback,
  summarizeFeedback,
  type FeedbackVerdict,
} from "~/lib/feedback-store.server"

export async function loader() {
  const entries = await readFeedback(100)
  return Response.json(
    { entries, stats: summarizeFeedback(entries) },
    { headers: { "Cache-Control": "no-store" } }
  )
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 })
  }
  const body = (await request.json().catch(() => ({}))) as {
    verdict?: string
    question?: string
    reply?: string
    correction?: string
    actor?: string
  }
  const verdict: FeedbackVerdict | null =
    body.verdict === "up" || body.verdict === "down" ? body.verdict : null
  if (!verdict) {
    return Response.json({ error: "Verdict harus up atau down" }, { status: 400 })
  }
  const reply = body.reply?.trim()
  if (!reply) {
    return Response.json({ error: "Teks jawaban wajib diisi" }, { status: 400 })
  }
  const entry = await appendFeedback({
    actor: body.actor?.trim() || "Analis",
    verdict,
    question: body.question?.trim() || "",
    reply,
    correction: body.correction?.trim() || "",
  })
  try {
    await appendAudit({
      actor: entry.actor,
      kind: "human",
      action:
        verdict === "up"
          ? "Menilai jawaban AI akurat"
          : "Menandai jawaban AI perlu koreksi",
      detail: `Pertanyaan: ${entry.question.slice(0, 300)}${
        entry.correction ? `\nKoreksi: ${entry.correction}` : ""
      }`,
    })
  } catch {
    // Audit tidak boleh menggagalkan feedback
  }
  return Response.json({ entry }, { status: 201 })
}
