import type { LiveSeverity } from "~/lib/live-types"

export type RedZoneRing = {
  id: string
  ring: 1 | 2 | 3
  label: string
  radiusKm: number
  color: string
  fillOpacity: number
  severity: LiveSeverity
}

export type RedZonePlanData = {
  title: string
  area: string
  hazard: string
  basis: string
  center: [number, number]
  maxRadiusKm: number
  zones: RedZoneRing[]
  features: GeoJSON.FeatureCollection
  createdAt: string
}
