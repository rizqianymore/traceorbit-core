import { fetchJson, setHostMinInterval } from "./http-client.server"

setHostMinInterval("api.adsb.lol", 2_500)

export type AdsbLolAircraft = {
  hex?: string
  flight?: string | null
  r?: string | null
  t?: string | null
  alt_baro?: number | "ground" | null
  alt_geom?: number | null
  gs?: number | null
  track?: number | null
  baro_rate?: number | null
  geom_rate?: number | null
  lat?: number | null
  lon?: number | null
  seen_pos?: number | null
}

type AdsbLolResponse = {
  ac?: AdsbLolAircraft[] | null
  now?: number | null
  total?: number | null
}

export async function fetchAdsbLolAircraft(
  points: Array<[number, number]>,
  radiusNm = 250
): Promise<{ aircraft: AdsbLolAircraft[]; now: number | null }> {
  const merged = new Map<string, AdsbLolAircraft>()
  let now: number | null = null
  let succeeded = 0
  const failed: Array<[number, number]> = []

  const collect = (data: AdsbLolResponse) => {
    succeeded += 1
    if (typeof data.now === "number") now = data.now
    for (const aircraft of data.ac ?? []) {
      const hex = aircraft.hex?.trim().toLowerCase()
      if (!hex) continue
      const existing = merged.get(hex)
      if (!existing) {
        merged.set(hex, aircraft)
      } else if (
        (aircraft.seen_pos ?? Infinity) < (existing.seen_pos ?? Infinity)
      ) {
        merged.set(hex, aircraft)
      }
    }
  }

  for (const point of points) {
    const [latitude, longitude] = point
    try {
      const data = await fetchJson<AdsbLolResponse>(
        `https://api.adsb.lol/v2/point/${latitude}/${longitude}/${radiusNm}`,
        { timeoutMs: 9_000, attempts: 1 }
      )
      collect(data)
    } catch {
      failed.push(point)
    }
  }

  // Satu putaran retry untuk titik yang kena rate limit sementara.
  for (const [latitude, longitude] of failed) {
    await new Promise((resolve) => setTimeout(resolve, 3_000))
    try {
      const data = await fetchJson<AdsbLolResponse>(
        `https://api.adsb.lol/v2/point/${latitude}/${longitude}/${radiusNm}`,
        { timeoutMs: 9_000, attempts: 1 }
      )
      collect(data)
    } catch {}
  }

  if (succeeded === 0) {
    throw new Error("ADSB.lol tidak dapat dijangkau")
  }

  return { aircraft: [...merged.values()], now }
}
