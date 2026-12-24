import { useEffect, useId, useMemo, useState, type ReactNode } from "react"
import { destination } from "@turf/turf"
import type * as GeoJSON from "geojson"

import {
  MapArc,
  MapGeoJSON,
  MapMarker,
  MarkerContent,
  MarkerTooltip,
  useMap,
  type MapArcDatum,
  type MapArcLinePaint,
} from "~/components/ui/map"
import { CircleOverlay, RouteOverlay } from "~/components/geospatial/map-canvas"
import type { LiveConnection } from "~/lib/live-types"

export function GeoFence({
  center,
  radiusKm,
  color = "#facc15",
  label,
  visible = true,
}: {
  center: [number, number]
  radiusKm: number
  color?: string
  label?: string
  visible?: boolean
}) {
  const rawId = useId()
  const fenceId = `geofence-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`
  if (!visible || radiusKm <= 0) return null

  const labelPoint = destination(center, radiusKm, 0, {
    units: "kilometers",
  }).geometry.coordinates as [number, number]

  return (
    <>
      <CircleOverlay
        id={fenceId}
        center={center}
        radiusKm={radiusKm}
        color={color}
        fillOpacity={0.035}
        lineOpacity={0.75}
        lineWidth={1.3}
        steps={72}
      />
      {label ? (
        <AnnotationLayer
          annotations={[
            {
              id: "geofence-label",
              coordinates: labelPoint,
              label,
              tone: "warning",
            },
          ]}
        />
      ) : null}
    </>
  )
}

/* ------------------------------ RadiusZone ------------------------------ */

export function RadiusZone({
  center,
  radiusKm,
  color = "#a78bfa",
  label,
  visible = true,
  fillOpacity = 0.08,
}: {
  center: [number, number]
  radiusKm: number
  color?: string
  label?: string
  visible?: boolean
  fillOpacity?: number
}) {
  const rawId = useId()
  const zoneId = `radius-zone-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`
  if (!visible || radiusKm <= 0) return null

  const labelPoint = destination(center, radiusKm, 22.5, {
    units: "kilometers",
  }).geometry.coordinates as [number, number]

  return (
    <>
      <CircleOverlay
        id={zoneId}
        center={center}
        radiusKm={radiusKm}
        color={color}
        fillOpacity={fillOpacity}
        lineOpacity={0.65}
        lineWidth={1.2}
        steps={64}
      />
      {label ? (
        <AnnotationLayer
          annotations={[
            {
              id: "radius-label",
              coordinates: labelPoint,
              label,
              tone: "info",
            },
          ]}
        />
      ) : null}
    </>
  )
}

/* ------------------------------- RoutePath ------------------------------ */

export function RoutePath({
  coordinates,
  color = "#38bdf8",
  width = 1.4,
  opacity = 0.7,
  id,
}: {
  coordinates: Array<[number, number]>
  color?: string
  width?: number
  opacity?: number
  id?: string
}) {
  const rawId = useId()
  const routeId = id ?? `route-path-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`
  return (
    <RouteOverlay
      id={routeId}
      coordinates={coordinates}
      color={color}
      width={width}
      opacity={opacity}
    />
  )
}

/* ---------------------------- ConnectionLines --------------------------- */

const ARC_PAINT: MapArcLinePaint = {
  "line-color": ["get", "color"],
  "line-width": [
    "match",
    ["get", "severity"],
    "critical",
    2.2,
    "high",
    1.7,
    "medium",
    1.2,
    0.8,
  ],
  "line-opacity": 0.45,
}

export function ConnectionLines<T extends LiveConnection & MapArcDatum>({
  connections,
  visible = true,
  curvature = 0.12,
  onClick,
}: {
  connections: T[]
  visible?: boolean
  curvature?: number
  onClick?: (connection: T) => void
}) {
  if (!visible || connections.length === 0) return null

  return (
    <MapArc<T>
      data={connections}
      curvature={curvature}
      interactive
      paint={ARC_PAINT}
      hoverPaint={{ "line-width": 2.6, "line-opacity": 0.9 }}
      onClick={(event) => onClick?.(event.arc)}
    />
  )
}

/* ----------------------------- CoordinateGrid --------------------------- */

function gridStep(zoom: number) {
  if (zoom < 4) return 5
  if (zoom < 5.5) return 2
  if (zoom < 7) return 1
  if (zoom < 8.5) return 0.5
  if (zoom < 10) return 0.1
  return 0.05
}

function buildGraticule(
  bounds: { west: number; south: number; east: number; north: number },
  zoom: number
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const step = gridStep(zoom)
  const features: Array<GeoJSON.Feature<GeoJSON.LineString>> = []
  const decimals = step < 1 ? (step < 0.1 ? 2 : 1) : 0
  const startLon = Math.floor(bounds.west / step) * step
  const endLon = Math.ceil(bounds.east / step) * step
  const startLat = Math.floor(bounds.south / step) * step
  const endLat = Math.ceil(bounds.north / step) * step

  let guard = 0
  for (let lon = startLon; lon <= endLon + 1e-6 && guard < 400; lon += step) {
    guard += 1
    const value = Number(lon.toFixed(decimals))
    features.push({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [value, bounds.south - step],
          [value, bounds.north + step],
        ],
      },
    })
  }
  for (let lat = startLat; lat <= endLat + 1e-6 && guard < 800; lat += step) {
    guard += 1
    const value = Number(lat.toFixed(decimals))
    features.push({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [bounds.west - step, value],
          [bounds.east + step, value],
        ],
      },
    })
  }
  return { type: "FeatureCollection", features }
}

export function CoordinateGrid({ visible }: { visible: boolean }) {
  const { map, isLoaded } = useMap()
  const [grid, setGrid] = useState<
    GeoJSON.FeatureCollection<GeoJSON.LineString>
  >({ type: "FeatureCollection", features: [] })

  useEffect(() => {
    if (!isLoaded || !map || !visible) return

    const update = () => {
      const bounds = map.getBounds()
      setGrid(
        buildGraticule(
          {
            west: bounds.getWest(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            north: bounds.getNorth(),
          },
          map.getZoom()
        )
      )
    }

    update()
    map.on("moveend", update)
    map.on("zoomend", update)
    return () => {
      map.off("moveend", update)
      map.off("zoomend", update)
    }
  }, [isLoaded, map, visible])

  if (!visible || grid.features.length === 0) return null

  return (
    <MapGeoJSON
      id="grid-koordinat"
      data={grid}
      fillPaint={false}
      linePaint={{
        "line-color": "#94a3b8",
        "line-width": 0.55,
        "line-opacity": 0.16,
      }}
    />
  )
}

/* ----------------------------- AnnotationLayer -------------------------- */

export type MapAnnotation = {
  id: string
  coordinates: [number, number]
  label: ReactNode
  tone?: "info" | "danger" | "warning" | "success"
  tooltip?: ReactNode
  pulse?: boolean
  onClick?: () => void
}

const toneClass: Record<NonNullable<MapAnnotation["tone"]>, string> = {
  info: "border-border bg-background/95 text-foreground",
  danger: "border-destructive/60 bg-destructive/15 text-foreground",
  warning: "border-amber-500/60 bg-amber-950/90 text-amber-100",
  success: "border-emerald-500/60 bg-emerald-950/90 text-emerald-100",
}

const dotClass: Record<NonNullable<MapAnnotation["tone"]>, string> = {
  info: "bg-sky-400",
  danger: "bg-red-500",
  warning: "bg-amber-400",
  success: "bg-emerald-400",
}

export function AnnotationLayer({
  annotations,
}: {
  annotations: MapAnnotation[]
}) {
  return (
    <>
      {annotations.map((annotation) => {
        const tone = annotation.tone ?? "info"
        return (
          <MapMarker
            key={annotation.id}
            longitude={annotation.coordinates[0]}
            latitude={annotation.coordinates[1]}
            onClick={annotation.onClick}
          >
            <MarkerContent>
              <div
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shadow-md backdrop-blur sm:text-xs ${toneClass[tone]}`}
              >
                <span className="relative flex size-2">
                  {annotation.pulse ? (
                    <span
                      className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 ${dotClass[tone]}`}
                    />
                  ) : null}
                  <span
                    className={`relative inline-flex size-2 rounded-full ${dotClass[tone]}`}
                  />
                </span>
                {annotation.label}
              </div>
            </MarkerContent>
            {annotation.tooltip ? (
              <MarkerTooltip>{annotation.tooltip}</MarkerTooltip>
            ) : null}
          </MapMarker>
        )
      })}
    </>
  )
}
