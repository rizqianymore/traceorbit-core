import type { Route } from "./+types/api.live"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { checkRateLimit, rateLimitResponse } from "~/lib/request-guard.server"
import {
  requireApiUser,
  resolveUser,
  withAuthHeaders,
} from "~/lib/supabase.server"

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const limit = checkRateLimit(
    request,
    resolved.user?.id ?? null,
    "live",
    60,
    60_000
  )
  if (!limit.allowed) {
    return withAuthHeaders(rateLimitResponse(limit), resolved.headers)
  }

  const url = new URL(request.url)
  const includeNews = url.searchParams.get("news") === "1"
  const snapshot = await getLiveSnapshot({ includeNews })
  return withAuthHeaders(
    Response.json(
      { snapshot },
      {
        headers: {
          "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
        },
      }
    ),
    resolved.headers
  )
}
