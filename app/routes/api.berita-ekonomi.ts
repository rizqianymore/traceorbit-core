import type { Route } from "./+types/api.berita-ekonomi"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import {
  economyNewsTopicLabel,
  type EconomyNewsTopic,
} from "~/lib/economy-types"

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const topicParam = url.searchParams.get("topic")?.toLowerCase() ?? ""
  const query = url.searchParams.get("q")?.trim().toLowerCase() ?? ""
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

  return Response.json(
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
    { headers: { "Cache-Control": "no-store" } }
  )
}
