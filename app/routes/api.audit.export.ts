import type { Route } from "./+types/api.audit.export"

import { localStore, readAudit } from "~/lib/audit-store.server"
import {
  checkRateLimitAsync,
  rateLimitResponse,
} from "~/lib/request-guard.server"
import {
  requireApiUser,
  resolveUser,
  withAuthHeaders,
} from "~/lib/supabase.server"

function csvEscape(value: string) {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  const safe = neutralized.replace(/"/g, '""')
  return `"${safe}"`
}

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized
  const { user, headers } = resolved

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "audit-export",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), headers)
  }

  const url = new URL(request.url)
  const format = url.searchParams.get("format") === "csv" ? "csv" : "json"
  const store =
    resolved.supabase && user
      ? { supabase: resolved.supabase, userId: user.id }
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
    return withAuthHeaders(
      new Response(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="traceorbit-audit.csv"',
          "Cache-Control": "no-store",
        },
      }),
      headers
    )
  }

  return withAuthHeaders(
    new Response(JSON.stringify(rows, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="traceorbit-audit.json"',
        "Cache-Control": "no-store",
      },
    }),
    headers
  )
}
