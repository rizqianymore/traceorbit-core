import { getLiveSnapshot } from "~/lib/live-data.server"

export async function loader() {
  const snapshot = await getLiveSnapshot()
  return Response.json(
    { snapshot },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  )
}
