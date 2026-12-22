import { useMemo } from "react"
import { circle, lineString, sector } from "@turf/turf"
import type * as GeoJSON from "geojson"

import { MapGeoJSON } from "~/components/ui/map"

export type TacticalOverlay =
  | {
      type: "ring"
      label: string
      center: [number, number]
      radiiKm: number[]
      color?: string
    }
  | {
      type: "sector"
      label: string
      origin: [number, number]
      bearing: number
      spread: number
      radiusKm: number
      color?: string
    }
  | {
      type: "corridor"
      label: string
      points: Array<[number, number]>
      color?: string
    }

export function AiOverlays({ overlays }: { overlays: TacticalOverlay[] }) {
  const { polygons, lines } = useMemo(() => {
    const polygonFeatures: GeoJSON.Feature[] = []
    const lineFeatures: GeoJSON.Feature[] = []

    for (const overlay of overlays) {
      if (overlay.type === "ring") {
        const color = overlay.color ?? "#ef4444"
        for (const radiusKm of overlay.radiiKm) {
          if (radiusKm <= 0) continue
          const poly = circle(overlay.center, radiusKm, {
            steps: 64,
            units: "kilometers",
            properties: { label: overlay.label, color, radiusKm },
          })
          polygonFeatures.push(poly)
        }
      } else if (overlay.type === "sector") {
        const color = overlay.color ?? "#3b82f6"
        const half = Math.max(5, Math.min(90, overlay.spread / 2))
        const poly = sector(
          overlay.origin,
          Math.max(1, overlay.radiusKm),
          overlay.bearing - half,
          overlay.bearing + half,
          {
            steps: 32,
            units: "kilometers",
            properties: { label: overlay.label, color },
          }
        )
        polygonFeatures.push(poly)
      } else if (overlay.type === "corridor" && overlay.points.length >= 2) {
        const color = overlay.color ?? "#f59e0b"
        lineFeatures.push(
          lineString(overlay.points, { label: overlay.label, color })
        )
      }
    }

    return {
      polygons: {
        type: "FeatureCollection",
        features: polygonFeatures,
      } satisfies GeoJSON.FeatureCollection,
      lines: {
        type: "FeatureCollection",
        features: lineFeatures,
      } satisfies GeoJSON.FeatureCollection,
    }
  }, [overlays])

  if (overlays.length === 0) return null

  return (
    <>
      {polygons.features.length > 0 ? (
        <MapGeoJSON
          data={polygons}
          fillPaint={{
            "fill-color": ["coalesce", ["get", "color"], "#ef4444"],
            "fill-opacity": 0.16,
          }}
          linePaint={{
            "line-color": ["coalesce", ["get", "color"], "#ef4444"],
            "line-width": 1.5,
            "line-opacity": 0.85,
          }}
        />
      ) : null}

      {lines.features.length > 0 ? (
        <MapGeoJSON
          data={lines}
          linePaint={{
            "line-color": ["coalesce", ["get", "color"], "#f59e0b"],
            "line-width": 2.5,
            "line-dasharray": [2, 2],
            "line-opacity": 0.9,
          }}
        />
      ) : null}
    </>
  )
}
