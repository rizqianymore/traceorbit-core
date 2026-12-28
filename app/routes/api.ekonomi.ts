import type { Route } from "./+types/api.ekonomi"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import {
  checkRateLimitAsync,
  rateLimitResponse,
} from "~/lib/request-guard.server"
import {
  requireApiUser,
  resolveUser,
  withAuthHeaders,
} from "~/lib/supabase.server"

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const limit = await checkRateLimitAsync(
    resolved,
    request,
    "ekonomi",
    60,
    60_000
  )
  if (!limit.allowed) {
    return withAuthHeaders(rateLimitResponse(limit), resolved.headers)
  }

  const snapshot = await getEconomySnapshot()
  return withAuthHeaders(
    Response.json(
      { snapshot },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}
