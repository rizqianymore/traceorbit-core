import type { Route } from "./+types/dashboard._index"

import { ThreatNetwork } from "~/components/dashboard/threat-network"
import { getLiveSnapshot } from "~/lib/live-data.server"

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Peta | TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

// Auth sudah dicek di parent route (dashboard-layout.tsx) agar tidak double round-trip ke Supabase.
export async function loader() {
  return { snapshot: await getLiveSnapshot({ includeNews: false }) }
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  return <ThreatNetwork initialSnapshot={loaderData.snapshot} />
}
