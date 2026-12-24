import { useMemo } from "react"
import { bearing, circle, destination, distance, lineString } from "@turf/turf"
import type * as GeoJSON from "geojson"

import {
  AzimuthFan,
  BearingVisualization,
  CoordinateCircles,
  CoverageArea,
  DirectionalSectorOverlay,
  EllipseOverlay,
  FieldOfViewCone,
  GeospatialBufferZone,
  PolygonFootprint,
  RadarSweep,
  VoronoiPolygon,
} from "~/components/geospatial/directional-overlays"
import { MapGeoJSON, MapMarker, MarkerContent } from "~/components/ui/map"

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
  | {
      type: "fov"
      label: string
      origin: [number, number]
      bearing: number
      angle?: number
      radiusKm: number
      color?: string
    }
  | {
      type: "azimuth"
      label: string
      origin: [number, number]
      bearing: number
      spread?: number
      radiusKm: number
      color?: string
    }
  | {
      type: "buffer"
      label: string
      center: [number, number]
      radiusKm: number
      color?: string
    }
  | {
      type: "ellipse"
      label: string
      center: [number, number]
      semiMajorKm: number
      semiMinorKm: number
      rotationDeg?: number
      color?: string
    }
  | {
      type: "footprint"
      label: string
      coordinates: Array<[number, number]>
      color?: string
    }
  | {
      type: "coverage"
      label: string
      zones: Array<{ name?: string; center: [number, number]; radiusKm: number }>
      color?: string
    }
  | {
      type: "bearing"
      label: string
      origin: [number, number]
      bearing: number
      lengthKm: number
      color?: string
    }
  | {
      type: "radar"
      label: string
      center: [number, number]
      radiusKm: number
      sweepWidthDeg?: number
      color?: string
    }
  | {
      type: "voronoi"
      label: string
      points: Array<[number, number]>
      color?: string
    }
  | {
      type: "coord_circles"
      label: string
      center: [number, number]
      radiiKm: number[]
      color?: string
    }

type TacticalLabel = {
  id: string
  coordinates: [number, number]
  text: string
  color: string
  subtle?: boolean
}

function isCoord(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    Math.abs(value[0]) <= 180 &&
    Math.abs(value[1]) <= 90
  )
}

function isPosNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
}

export function getOverlayCenter(
  overlay: TacticalOverlay
): [number, number] | null {
  switch (overlay.type) {
    case "ring":
    case "buffer":
    case "ellipse":
    case "radar":
    case "coord_circles":
      return isCoord(overlay.center) ? overlay.center : null
    case "sector":
    case "fov":
    case "azimuth":
    case "bearing":
      return isCoord(overlay.origin) ? overlay.origin : null
    case "corridor":
    case "voronoi":
      return overlay.points.find(isCoord) ?? null
    case "footprint":
      return overlay.coordinates.find(isCoord) ?? null
    case "coverage":
      return overlay.zones.find((zone) => isCoord(zone.center))?.center ?? null
  }
}

export function getOverlayBounds(
  overlays: TacticalOverlay[]
): [[number, number], [number, number]] | null {
  let minLon = Infinity
  let minLat = Infinity
  let maxLon = -Infinity
  let maxLat = -Infinity

  const extend = (coord: [number, number]) => {
    if (!isCoord(coord)) return
    minLon = Math.min(minLon, coord[0])
    maxLon = Math.max(maxLon, coord[0])
    minLat = Math.min(minLat, coord[1])
    maxLat = Math.max(maxLat, coord[1])
  }

  const extendRadius = (center: [number, number], radiusKm: number) => {
    if (!isCoord(center) || !isPosNum(radiusKm)) return
    extend(center)
    const r = Math.min(radiusKm, 2000)
    for (const deg of [0, 90, 180, 270]) {
      const pt = destination(center, r, deg, { units: "kilometers" }).geometry
        .coordinates as [number, number]
      extend(pt)
    }
  }

  for (const overlay of overlays) {
    switch (overlay.type) {
      case "ring":
      case "coord_circles": {
        const maxR = Math.max(
          0,
          ...(Array.isArray(overlay.radiiKm) ? overlay.radiiKm : []).filter(
            isPosNum
          )
        )
        extendRadius(overlay.center, maxR)
        break
      }
      case "buffer":
      case "radar":
        extendRadius(overlay.center, overlay.radiusKm)
        break
      case "ellipse":
        extendRadius(
          overlay.center,
          Math.max(overlay.semiMajorKm ?? 0, overlay.semiMinorKm ?? 0)
        )
        break
      case "sector":
      case "fov":
      case "azimuth": {
        extend(overlay.origin)
        if (isCoord(overlay.origin) && isPosNum(overlay.radiusKm)) {
          const tip = destination(
            overlay.origin,
            Math.min(overlay.radiusKm, 2000),
            overlay.bearing ?? 0,
            { units: "kilometers" }
          ).geometry.coordinates as [number, number]
          extend(tip)
        }
        break
      }
      case "bearing": {
        extend(overlay.origin)
        if (isCoord(overlay.origin) && isPosNum(overlay.lengthKm)) {
          const tip = destination(
            overlay.origin,
            Math.min(overlay.lengthKm, 2000),
            overlay.bearing ?? 0,
            { units: "kilometers" }
          ).geometry.coordinates as [number, number]
          extend(tip)
        }
        break
      }
      case "corridor":
      case "voronoi":
        for (const pt of overlay.points ?? []) extend(pt)
        break
      case "footprint":
        for (const pt of overlay.coordinates ?? []) extend(pt)
        break
      case "coverage":
        for (const zone of overlay.zones ?? []) {
          extendRadius(zone.center, zone.radiusKm)
        }
        break
    }
  }

  if (
    !Number.isFinite(minLon) ||
    !Number.isFinite(minLat) ||
    !Number.isFinite(maxLon) ||
    !Number.isFinite(maxLat)
  ) {
    return null
  }
  return [
    [minLon, minLat],
    [maxLon, maxLat],
  ]
}

export function AiOverlays({ overlays }: { overlays: TacticalOverlay[] }) {
  const { polygons, outerRings, lines, arrowLines, endpoints, labels } =
    useMemo(() => {
      const polygonFeatures: GeoJSON.Feature[] = []
      const outerRingFeatures: GeoJSON.Feature[] = []
      const lineFeatures: GeoJSON.Feature[] = []
      const arrowFeatures: GeoJSON.Feature[] = []
      const endpointDots: Array<{
        id: string
        coordinates: [number, number]
        color: string
      }> = []
      const tacticalLabels: TacticalLabel[] = []

      overlays.forEach((overlay, idx) => {
        if (overlay.type === "ring" && isCoord(overlay.center)) {
          const color = overlay.color ?? "#ef4444"
          const sorted = (overlay.radiiKm ?? [])
            .filter(isPosNum)
            .slice()
            .sort((a, b) => b - a)

          sorted.forEach((radiusKm, rIdx) => {
            const poly = circle(overlay.center, radiusKm, {
              steps: 72,
              units: "kilometers",
              properties: {
                label: overlay.label,
                color,
                radiusKm,
                fillOpacity:
                  sorted.length === 1
                    ? 0.16
                    : rIdx === sorted.length - 1
                      ? 0.24
                      : rIdx === 0
                        ? 0.08
                        : 0.14,
                lineOpacity: rIdx === sorted.length - 1 ? 0.92 : 0.72,
                lineWidth: rIdx === sorted.length - 1 ? 1.8 : 1.15,
              },
            })
            polygonFeatures.push(poly)

            if (rIdx === 0) {
              outerRingFeatures.push(
                lineString(poly.geometry.coordinates[0], { color })
              )
            }

            const labelPos = destination(overlay.center, radiusKm, 42, {
              units: "kilometers",
            }).geometry.coordinates as [number, number]
            tacticalLabels.push({
              id: `ring-${idx}-${radiusKm}`,
              coordinates: labelPos,
              text: `${Math.round(radiusKm)} km`,
              color,
              subtle: true,
            })
          })

          if (overlay.label) {
            tacticalLabels.push({
              id: `ring-center-${idx}`,
              coordinates: overlay.center,
              text: overlay.label,
              color,
            })
          }
        } else if (overlay.type === "corridor") {
          const pts = (overlay.points ?? []).filter(isCoord)
          if (pts.length >= 2) {
            const color = overlay.color ?? "#f59e0b"
            lineFeatures.push(
              lineString(pts, { label: overlay.label, color })
            )

            // Directional arrowhead on final segment
            const prev = pts[pts.length - 2]
            const tip = pts[pts.length - 1]
            const segKm = distance(prev, tip, { units: "kilometers" })
            if (segKm > 0.5) {
              const dir = bearing(prev, tip)
              const headKm = Math.max(12, Math.min(85, segKm * 0.12))
              const left = destination(tip, headKm, dir + 150, {
                units: "kilometers",
              }).geometry.coordinates as [number, number]
              const right = destination(tip, headKm, dir - 150, {
                units: "kilometers",
              }).geometry.coordinates as [number, number]
              arrowFeatures.push(lineString([left, tip, right], { color }))
            }

            endpointDots.push(
              {
                id: `corridor-start-${idx}`,
                coordinates: pts[0],
                color,
              },
              {
                id: `corridor-end-${idx}`,
                coordinates: tip,
                color,
              }
            )

            if (overlay.label) {
              const midIdx = Math.floor(pts.length / 2)
              const mid =
                pts.length % 2 === 1
                  ? pts[midIdx]
                  : ([
                      (pts[midIdx - 1][0] + pts[midIdx][0]) / 2,
                      (pts[midIdx - 1][1] + pts[midIdx][1]) / 2,
                    ] as [number, number])
              tacticalLabels.push({
                id: `corridor-${idx}`,
                coordinates: mid,
                text: overlay.label,
                color,
                subtle: true,
              })
            }
          }
        } else if (
          (overlay.type === "sector" ||
            overlay.type === "fov" ||
            overlay.type === "azimuth") &&
          isCoord(overlay.origin) &&
          isPosNum(overlay.radiusKm) &&
          overlay.label
        ) {
          const color =
            overlay.color ??
            (overlay.type === "sector"
              ? "#3b82f6"
              : overlay.type === "fov"
                ? "#60a5fa"
                : "#a78bfa")
          const tip = destination(
            overlay.origin,
            overlay.radiusKm * 0.72,
            overlay.bearing ?? 0,
            { units: "kilometers" }
          ).geometry.coordinates as [number, number]
          tacticalLabels.push({
            id: `${overlay.type}-${idx}`,
            coordinates: tip,
            text: overlay.label,
            color,
            subtle: true,
          })
        } else if (
          (overlay.type === "buffer" || overlay.type === "radar") &&
          isCoord(overlay.center) &&
          isPosNum(overlay.radiusKm) &&
          overlay.label
        ) {
          const color =
            overlay.color ?? (overlay.type === "buffer" ? "#22d3ee" : "#38bdf8")
          const edge = destination(overlay.center, overlay.radiusKm, 315, {
            units: "kilometers",
          }).geometry.coordinates as [number, number]
          tacticalLabels.push({
            id: `${overlay.type}-${idx}`,
            coordinates: edge,
            text: overlay.label,
            color,
            subtle: true,
          })
        } else if (
          overlay.type === "ellipse" &&
          isCoord(overlay.center) &&
          overlay.label
        ) {
          tacticalLabels.push({
            id: `ellipse-${idx}`,
            coordinates: overlay.center,
            text: overlay.label,
            color: overlay.color ?? "#f472b6",
            subtle: true,
          })
        } else if (overlay.type === "footprint" && overlay.label) {
          const pts = (overlay.coordinates ?? []).filter(isCoord)
          if (pts.length >= 3) {
            const lon = pts.reduce((acc, p) => acc + p[0], 0) / pts.length
            const lat = pts.reduce((acc, p) => acc + p[1], 0) / pts.length
            tacticalLabels.push({
              id: `footprint-${idx}`,
              coordinates: [lon, lat],
              text: overlay.label,
              color: overlay.color ?? "#f97316",
              subtle: true,
            })
          }
        }
      })

      return {
        polygons: {
          type: "FeatureCollection",
          features: polygonFeatures,
        } satisfies GeoJSON.FeatureCollection,
        outerRings: {
          type: "FeatureCollection",
          features: outerRingFeatures,
        } satisfies GeoJSON.FeatureCollection,
        lines: {
          type: "FeatureCollection",
          features: lineFeatures,
        } satisfies GeoJSON.FeatureCollection,
        arrowLines: {
          type: "FeatureCollection",
          features: arrowFeatures,
        } satisfies GeoJSON.FeatureCollection,
        endpoints: endpointDots,
        labels: tacticalLabels,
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
            "fill-opacity": ["coalesce", ["get", "fillOpacity"], 0.14],
          }}
          linePaint={{
            "line-color": ["coalesce", ["get", "color"], "#ef4444"],
            "line-width": ["coalesce", ["get", "lineWidth"], 1.3],
            "line-opacity": ["coalesce", ["get", "lineOpacity"], 0.78],
          }}
        />
      ) : null}

      {outerRings.features.length > 0 ? (
        <MapGeoJSON
          data={outerRings}
          fillPaint={false}
          linePaint={{
            "line-color": ["coalesce", ["get", "color"], "#ef4444"],
            "line-width": 1.1,
            "line-dasharray": [4, 3],
            "line-opacity": 0.55,
          }}
        />
      ) : null}

      {lines.features.length > 0 ? (
        <MapGeoJSON
          data={lines}
          fillPaint={false}
          linePaint={{
            "line-color": ["coalesce", ["get", "color"], "#f59e0b"],
            "line-width": 2.4,
            "line-dasharray": [2.5, 2],
            "line-opacity": 0.92,
          }}
        />
      ) : null}

      {arrowLines.features.length > 0 ? (
        <MapGeoJSON
          data={arrowLines}
          fillPaint={false}
          linePaint={{
            "line-color": ["coalesce", ["get", "color"], "#f59e0b"],
            "line-width": 2.6,
            "line-opacity": 0.95,
          }}
        />
      ) : null}

      {endpoints.map((dot) => (
        <MapMarker
          key={dot.id}
          longitude={dot.coordinates[0]}
          latitude={dot.coordinates[1]}
        >
          <MarkerContent>
            <span
              className="pointer-events-none block size-2.5 rounded-full border border-background shadow-sm"
              style={{ backgroundColor: dot.color }}
            />
          </MarkerContent>
        </MapMarker>
      ))}

      {overlays.map((overlay, index) => {
        const key = `${overlay.type}-${index}`
        switch (overlay.type) {
          case "sector":
            if (!isCoord(overlay.origin) || !isPosNum(overlay.radiusKm))
              return null
            return (
              <DirectionalSectorOverlay
                key={key}
                center={overlay.origin}
                radiusKm={Math.max(1, overlay.radiusKm)}
                azimuth={overlay.bearing ?? 0}
                widthDeg={Math.max(10, Math.min(65, overlay.spread ?? 28))}
                color={overlay.color ?? "#3b82f6"}
                fillOpacity={0.22}
                lineOpacity={0.9}
                lineWidth={1.3}
              />
            )
          case "fov":
            if (!isCoord(overlay.origin) || !isPosNum(overlay.radiusKm))
              return null
            return (
              <FieldOfViewCone
                key={key}
                center={overlay.origin}
                radiusKm={Math.max(1, overlay.radiusKm)}
                bearing={overlay.bearing ?? 0}
                angle={Math.max(8, Math.min(45, overlay.angle ?? 22))}
                color={overlay.color ?? "#60a5fa"}
                fillOpacity={0.24}
                lineOpacity={0.88}
              />
            )
          case "azimuth":
            if (!isCoord(overlay.origin) || !isPosNum(overlay.radiusKm))
              return null
            return (
              <AzimuthFan
                key={key}
                center={overlay.origin}
                radiusKm={Math.max(1, overlay.radiusKm)}
                azimuth={overlay.bearing ?? 0}
                spread={overlay.spread ?? 110}
                color={overlay.color ?? "#a78bfa"}
                fillOpacity={0.12}
                lineOpacity={0.65}
              />
            )
          case "buffer":
            if (!isCoord(overlay.center) || !isPosNum(overlay.radiusKm))
              return null
            return (
              <GeospatialBufferZone
                key={key}
                center={overlay.center}
                radiusKm={Math.max(1, overlay.radiusKm)}
                color={overlay.color ?? "#22d3ee"}
                fillOpacity={0.09}
                lineOpacity={0.75}
                lineWidth={1.2}
              />
            )
          case "ellipse":
            if (
              !isCoord(overlay.center) ||
              !isPosNum(overlay.semiMajorKm) ||
              !isPosNum(overlay.semiMinorKm)
            )
              return null
            return (
              <EllipseOverlay
                key={key}
                center={overlay.center}
                semiMajorKm={Math.max(1, overlay.semiMajorKm)}
                semiMinorKm={Math.max(1, overlay.semiMinorKm)}
                rotationDeg={overlay.rotationDeg ?? 0}
                color={overlay.color ?? "#f472b6"}
                fillOpacity={0.14}
                lineOpacity={0.75}
              />
            )
          case "footprint": {
            const pts = (overlay.coordinates ?? []).filter(isCoord)
            if (pts.length < 3) return null
            const ring = [...pts]
            const first = ring[0]
            const last = ring[ring.length - 1]
            if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first)
            return (
              <PolygonFootprint
                key={key}
                data={{
                  type: "FeatureCollection",
                  features: [
                    {
                      type: "Feature",
                      properties: { label: overlay.label },
                      geometry: { type: "Polygon", coordinates: [ring] },
                    },
                  ],
                }}
                color={overlay.color ?? "#f97316"}
                fillOpacity={0.14}
                lineOpacity={0.85}
              />
            )
          }
          case "coverage": {
            const zones = (overlay.zones ?? []).filter(
              (zone) => isCoord(zone.center) && isPosNum(zone.radiusKm)
            )
            if (zones.length === 0) return null
            return (
              <CoverageArea
                key={key}
                zones={zones}
                color={overlay.color ?? "#f97316"}
                fillOpacity={0.09}
                lineOpacity={0.65}
              />
            )
          }
          case "bearing":
            if (!isCoord(overlay.origin) || !isPosNum(overlay.lengthKm))
              return null
            return (
              <BearingVisualization
                key={key}
                origin={overlay.origin}
                bearingDeg={overlay.bearing ?? 0}
                lengthKm={Math.max(1, overlay.lengthKm)}
                color={overlay.color ?? "#e9d5ff"}
                label={overlay.label}
              />
            )
          case "radar":
            if (!isCoord(overlay.center) || !isPosNum(overlay.radiusKm))
              return null
            return (
              <RadarSweep
                key={key}
                center={overlay.center}
                radiusKm={Math.max(1, overlay.radiusKm)}
                sweepWidthDeg={overlay.sweepWidthDeg ?? 34}
                color={overlay.color ?? "#38bdf8"}
              />
            )
          case "voronoi": {
            const pts = (overlay.points ?? []).filter(isCoord)
            if (pts.length < 3) return null
            return (
              <VoronoiPolygon
                key={key}
                points={pts}
                color={overlay.color ?? "#38bdf8"}
              />
            )
          }
          case "coord_circles": {
            const radii = (overlay.radiiKm ?? []).filter(isPosNum)
            if (!isCoord(overlay.center) || radii.length === 0) return null
            return (
              <CoordinateCircles
                key={key}
                center={overlay.center}
                radiiKm={radii}
                color={overlay.color ?? "#94a3b8"}
              />
            )
          }
          default:
            return null
        }
      })}

      {labels.map((item) => (
        <MapMarker
          key={item.id}
          longitude={item.coordinates[0]}
          latitude={item.coordinates[1]}
        >
          <MarkerContent>
            <div
              className={
                item.subtle
                  ? "pointer-events-none rounded-md bg-background/90 px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap text-foreground shadow-sm backdrop-blur-sm sm:text-[11px]"
                  : "pointer-events-none flex items-center gap-1.5 rounded-md bg-background/95 px-2 py-1 font-mono text-[11px] font-semibold whitespace-nowrap text-foreground shadow backdrop-blur-sm sm:text-xs"
              }
              style={{
                borderLeft: item.subtle
                  ? `2.5px solid ${item.color}`
                  : `3px solid ${item.color}`,
              }}
            >
              {item.text}
            </div>
          </MarkerContent>
        </MapMarker>
      ))}
    </>
  )
}
