import type { Route } from "./+types/api.audit.export"

import { localStore, readAudit } from "~/lib/audit-store.server"
import { createSupabaseServer, resolveUser } from "~/lib/supabase.server"

function csvEscape(value: string) {
  const safe = value.replace(/"/g, '""')
  return `"${safe}"`
}

export async function loader({ request }: Route.LoaderArgs) {
  const { user, headers, configured } = await resolveUser(request)
  if (configured && !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers })
  }

  const url = new URL(request.url)
  const format = url.searchParams.get("format") === "csv" ? "csv" : "json"
  const server = configured ? createSupabaseServer(request) : null
  const store =
    server && user
      ? { supabase: server.supabase, userId: user.id }
      : localStore
  const rows = await readAudit(200, store)

  if (format === "csv") {
    const header = ["id", "at", "actor", "kind", "action", "detail"].join(",")
    const body = rows.map((row) =>
      [
        csvEscape(String(row.id ?? "")),
        csvEscape(String(row.at ?? "")),
        csvEscape(String(row.actor ?? "")),
        csvEscape(String(row.kind ?? "")),
        csvEscape(String(row.action ?? "")),
        csvEscape(String(row.detail ?? "")),
      ].join(",")
    )
    const csv = [header, ...body].join("\n")
    return new Response(csv, {
      headers: {
        ...Object.fromEntries(headers.entries()),
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="traceorbit-audit.csv"',
        "Cache-Control": "no-store",
      },
    })
  }

  return new Response(JSON.stringify(rows, null, 2), {
    headers: {
      ...Object.fromEntries(headers.entries()),
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="traceorbit-audit.json"',
      "Cache-Control": "no-store",
    },
  })
}
