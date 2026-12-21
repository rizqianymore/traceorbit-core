import type { Route } from "./+types/api.audit"
import { appendAudit, readAudit } from "~/lib/audit-store.server"

export async function loader() {
  return Response.json({ entries: await readAudit(100) })
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 })
  }

  const body = (await request.json().catch(() => ({}))) as {
    actor?: string
    kind?: string
    action?: string
    detail?: string
  }

  if (!body.action?.trim()) {
    return Response.json({ error: "Aksi wajib diisi" }, { status: 400 })
  }

  const kind =
    body.kind === "agent" || body.kind === "system" || body.kind === "human"
      ? body.kind
      : "human"

  const entry = await appendAudit({
    actor: body.actor?.trim() || "Analis",
    kind,
    action: body.action.trim(),
    detail: body.detail?.trim() || "",
  })

  return Response.json({ entry }, { status: 201 })
}
