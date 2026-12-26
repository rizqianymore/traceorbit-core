import type { Route } from "./+types/dashboard._index"

import { data, redirect } from "react-router"

import { ThreatNetwork } from "~/components/dashboard/threat-network"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { isProductionMode, resolveUser } from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Peta · TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  if (!resolved.configured && isProductionMode()) {
    throw redirect("/login?error=supabase_not_configured", {
      headers: resolved.headers,
    })
  }
  if (resolved.configured && !resolved.user) {
    throw redirect("/login", { headers: resolved.headers })
  }
  return data(
    { snapshot: await getLiveSnapshot({ includeNews: false }) },
    { headers: resolved.headers }
  )
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  return <ThreatNetwork initialSnapshot={loaderData.snapshot} />
}
