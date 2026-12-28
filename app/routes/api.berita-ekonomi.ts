import type { Route } from "./+types/api.berita-ekonomi"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import {
  economyNewsTopicLabel,
  type EconomyNewsTopic,
} from "~/lib/economy-types"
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

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "berita-ekonomi",
    60,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const url = new URL(request.url)
  const topicParam = url.searchParams.get("topic")?.toLowerCase() ?? ""
  const query =
    url.searchParams.get("q")?.trim().toLowerCase().slice(0, 80) ?? ""
  const limitParam = Number.parseInt(url.searchParams.get("limit") ?? "", 10)
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 100)
    : 60

  const snapshot = await getEconomySnapshot()
  const topics = Object.keys(economyNewsTopicLabel) as EconomyNewsTopic[]
  const topic = topics.includes(topicParam as EconomyNewsTopic)
    ? (topicParam as EconomyNewsTopic)
    : null

  const news = snapshot.news
    .filter((item) => (topic ? item.topic === topic : true))
    .filter((item) =>
      query
        ? `${item.title} ${item.summary} ${item.source}`
            .toLowerCase()
            .includes(query)
        : true
    )
    .slice(0, limit)

  return withAuthHeaders(
    Response.json(
      {
        generatedAt: snapshot.generatedAt,
        timezone: snapshot.timezone,
        summary: {
          total: snapshot.news.length,
          returned: news.length,
          newestAt: snapshot.summary.newsNewestAt,
          sourcesOnline: snapshot.summary.newsSourcesOnline,
          sourcesTotal: snapshot.summary.newsSourcesTotal,
        },
        filter: { topic, q: query || null, limit },
        sources: snapshot.sources.filter((source) =>
          source.id.startsWith("news-")
        ),
        news,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}
