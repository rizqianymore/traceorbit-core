import { getEconomySnapshot } from "~/lib/economy-data.server"

export async function loader() {
  const snapshot = await getEconomySnapshot()
  return Response.json(
    { snapshot },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  )
}
