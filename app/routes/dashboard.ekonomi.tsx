import type { Route } from "./+types/dashboard.ekonomi"

import { EconomyDashboard } from "~/components/dashboard/economy-dashboard"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import { getLiveSnapshot } from "~/lib/live-data.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Ekonomi — TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader() {
  const [economy, live] = await Promise.all([
    getEconomySnapshot(),
    getLiveSnapshot({ includeNews: true }),
  ])

  return {
    economy,
    support: {
      summary: live.summary,
      sources: live.sources,
    },
  }
}

export default function Economy({ loaderData }: Route.ComponentProps) {
  return (
    <EconomyDashboard
      economy={loaderData.economy}
      support={loaderData.support}
    />
  )
}
