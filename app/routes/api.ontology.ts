import type { Route } from "./+types/api.ontology"
import { readAudit } from "~/lib/audit-store.server"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { buildImpactZones } from "~/lib/impact-zones"
import {
  requireApiUser,
  resolveUser,
  storeContext,
  withAuthHeaders,
} from "~/lib/supabase.server"
import {
  checkRateLimitAsync,
  rateLimitResponse,
} from "~/lib/request-guard.server"

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const limit = await checkRateLimitAsync(
    resolved,
    request,
    "ontology",
    30,
    60_000
  )
  if (!limit.allowed) {
    return withAuthHeaders(rateLimitResponse(limit), resolved.headers)
  }

  const context = storeContext(resolved)

  const [snapshot, economy, audit] = await Promise.all([
    getLiveSnapshot({ includeNews: true }),
    getEconomySnapshot().catch(() => null),
    readAudit(30, context).catch(() => []),
  ])

  const regions = new Map<
    string,
    {
      id: string
      label: string
      longitude: number
      latitude: number
      signals: number
    }
  >()
  for (const signal of snapshot.signals) {
    if (signal.longitude === null || signal.latitude === null) continue
    if (signal.category === "penerbangan") continue
    const key = `${signal.metric || "Lokasi"}:${signal.longitude.toFixed(1)}:${signal.latitude.toFixed(1)}`
    const existing = regions.get(key)
    if (existing) {
      existing.signals += 1
    } else {
      regions.set(key, {
        id: key,
        label: signal.metric || "Lokasi",
        longitude: signal.longitude,
        latitude: signal.latitude,
        signals: 1,
      })
    }
  }

  const links: Array<{ from: string; to: string; type: string }> = []
  for (const signal of snapshot.signals.slice(0, 180)) {
    links.push({
      from: `signal:${signal.id}`,
      to: `source:${signal.sourceId}`,
      type: "from_source",
    })
    if (
      signal.longitude !== null &&
      signal.latitude !== null &&
      signal.category !== "penerbangan"
    ) {
      const key = `${signal.metric || "Lokasi"}:${signal.longitude.toFixed(1)}:${signal.latitude.toFixed(1)}`
      if (regions.has(key)) {
        links.push({
          from: `signal:${signal.id}`,
          to: `region:${key}`,
          type: "located_in",
        })
      }
    }
  }
  for (const entry of audit.slice(0, 15)) {
    links.push({
      from: `audit:${entry.id}`,
      to: `actor:${entry.actor}`,
      type: "performed_by",
    })
  }

  const zones = buildImpactZones(snapshot.signals, 24)
  return withAuthHeaders(
    Response.json(
      {
        generatedAt: snapshot.generatedAt,
        summary: {
          signals: snapshot.signals.length,
          sources: snapshot.sources.length,
          regions: regions.size,
          impactZones: zones.features.length,
          marketQuotes: economy?.quotes.length ?? 0,
          auditEntries: audit.length,
        },
        objects: {
          signals: snapshot.signals.map((signal) => ({
            id: signal.id,
            category: signal.category,
            severity: signal.severity,
            title: signal.title,
            source: signal.sourceId,
            occurredAt: signal.occurredAt,
            longitude: signal.longitude,
            latitude: signal.latitude,
          })),
          sources: snapshot.sources.map((source) => ({
            id: source.id,
            name: source.name,
            category: source.category,
            ok: source.ok,
            itemCount: source.itemCount,
            latencyMs: source.latencyMs,
            lastSuccessAt: source.lastSuccessAt,
          })),
          regions: [...regions.values()],
          impactZones: zones.features.map((feature) => feature.properties),
          market: economy
            ? {
                generatedAt: economy.generatedAt,
                summary: economy.summary,
                quotes: economy.quotes.map((quote) => ({
                  symbol: quote.symbol,
                  name: quote.name,
                  group: quote.group,
                  value: quote.value,
                  changePercent: quote.changePercent,
                })),
              }
            : null,
          audit: audit.slice(0, 15),
        },
        links,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}
