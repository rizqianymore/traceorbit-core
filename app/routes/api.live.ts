import type { Route } from "./+types/api.live"
import { getLiveSnapshot } from "~/lib/live-data.server"

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const includeNews = url.searchParams.get("news") === "1"
  const snapshot = await getLiveSnapshot({ includeNews })
  return Response.json(
    { snapshot },
    {
      headers: {
        "Cache-Control": "public, max-age=15, stale-while-revalidate=60",
      },
    }
  )
}
