import { useEffect, useId, useMemo, useState } from "react"
import {
  buffer,
  circle,
  destination,
  lineString,
  point,
  union,
  voronoi,
} from "@turf/turf"
import type * as GeoJSON from "geojson"

import {
  MapGeoJSON,
  type MapFillPaint,
  type MapLinePaint,
} from "~/components/ui/map"
import { CircleOverlay } from "~/components/geospatial/map-canvas"
import {
  AnnotationLayer,
  type MapAnnotation,
} from "~/components/geospatial/geo-overlays"

type Coord = [number, number]

function cleanId(raw: string) {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "")
}

function normalizeAzimuth(value: number) {
  return ((value % 360) + 360) % 360
}

function buildSector(
  center: Coord,
  radiusKm: number,
  azimuthDeg: number,
  widthDeg: number,
  steps = 48
): GeoJSON.Feature<GeoJSON.Polygon> {
  if (widthDeg >= 359.9) {
    return circle(center, Math.max(radiusKm, 0.05), {
      steps: 64,
      units: "kilometers",
    }) as GeoJSON.Feature<GeoJSON.Polygon>
  }
  const width = Math.max(2, widthDeg)
  const start = azimuthDeg - width / 2
  const ring: Coord[] = [center]
  for (let index = 0; index <= steps; index += 1) {
    const bearing = start + (width * index) / steps
    ring.push(
      destination(center, radiusKm, bearing, {
        units: "kilometers",
      }).geometry.coordinates as Coord
    )
  }
  ring.push(center)
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [ring] },
  }
}

function buildEllipse(
  center: Coord,
  semiMajorKm: number,
  semiMinorKm: number,
  rotationDeg: number,
  steps = 64
): GeoJSON.Feature<GeoJSON.Polygon> {
  const a = Math.max(semiMajorKm, 0.05)
  const b = Math.max(semiMinorKm, 0.05)
  const ring: Coord[] = []
  for (let index = 0; index <= steps; index += 1) {
    const t = (index / steps) * Math.PI * 2
    const localRadius =
      (a * b) / Math.sqrt((b * Math.cos(t)) ** 2 + (a * Math.sin(t)) ** 2)
    const bearing = rotationDeg + (t * 180) / Math.PI
    ring.push(
      destination(center, localRadius, bearing, {
        units: "kilometers",
      }).geometry.coordinates as Coord
    )
  }
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [ring] },
  }
}

export type DirectionalSectorOverlayProps = {
  id?: string
  center: Coord
  radiusKm: number
  azimuth: number
  widthDeg?: number
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  lineWidth?: number
  visible?: boolean
}

export function DirectionalSectorOverlay({
  id,
  center,
  radiusKm,
  azimuth,
  widthDeg = 90,
  color = "#38bdf8",
  fillOpacity = 0.18,
  lineOpacity = 0.75,
  lineWidth = 1.2,
  visible = true,
}: DirectionalSectorOverlayProps) {
  const rawId = useId()
  const sectorId = id ?? `sector-${cleanId(rawId)}`
  const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon>>(() => {
    if (radiusKm <= 0) return { type: "FeatureCollection", features: [] }
    return {
      type: "FeatureCollection",
      features: [
        buildSector(center, radiusKm, normalizeAzimuth(azimuth), widthDeg),
      ],
    }
  }, [center, radiusKm, azimuth, widthDeg])

  if (!visible || radiusKm <= 0) return null

  return (
    <MapGeoJSON
      id={sectorId}
      data={data}
      fillPaint={{
        "fill-color": color,
        "fill-opacity": fillOpacity,
      }}
      linePaint={{
        "line-color": color,
        "line-width": lineWidth,
        "line-opacity": lineOpacity,
      }}
    />
  )
}

/* ------------------------- Field of View (FOV) cone --------------------- */

export function FieldOfViewCone({
  center,
  radiusKm,
  bearing,
  angle = 60,
  color = "#c4b5fd",
  fillOpacity = 0.16,
  lineOpacity = 0.7,
  visible = true,
}: {
  center: Coord
  radiusKm: number
  bearing: number
  angle?: number
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  visible?: boolean
}) {
  return (
    <DirectionalSectorOverlay
      center={center}
      radiusKm={radiusKm}
      azimuth={bearing}
      widthDeg={angle}
      color={color}
      fillOpacity={fillOpacity}
      lineOpacity={lineOpacity}
      visible={visible}
    />
  )
}

/* ------------------------------ Azimuth fan ----------------------------- */

export function AzimuthFan({
  center,
  radiusKm,
  azimuth,
  spread = 120,
  color = "#a78bfa",
  fillOpacity = 0.06,
  lineOpacity = 0.35,
  visible = true,
}: {
  center: Coord
  radiusKm: number
  azimuth: number
  spread?: number
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  visible?: boolean
}) {
  return (
    <DirectionalSectorOverlay
      center={center}
      radiusKm={radiusKm}
      azimuth={azimuth}
      widthDeg={spread}
      color={color}
      fillOpacity={fillOpacity}
      lineOpacity={lineOpacity}
      visible={visible}
    />
  )
}

/* --------------------------- Geospatial buffer -------------------------- */

export function GeospatialBufferZone({
  center,
  radiusKm,
  color = "#22d3ee",
  fillOpacity = 0.08,
  lineOpacity = 0.55,
  lineWidth = 1,
  steps = 48,
  visible = true,
}: {
  center: Coord
  radiusKm: number
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  lineWidth?: number
  steps?: number
  visible?: boolean
}) {
  const rawId = useId()
  const data = useMemo<
    GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>
  >(() => {
    if (radiusKm <= 0) return { type: "FeatureCollection", features: [] }
    const buffered = buffer(point(center), radiusKm, {
      units: "kilometers",
      steps,
    })
    return {
      type: "FeatureCollection",
      features: buffered ? [buffered] : [],
    }
  }, [center, radiusKm, steps])

  if (!visible || data.features.length === 0) return null

  return (
    <MapGeoJSON
      id={`buffer-zone-${cleanId(rawId)}`}
      data={data}
      fillPaint={{
        "fill-color": color,
        "fill-opacity": fillOpacity,
      }}
      linePaint={{
        "line-color": color,
        "line-width": lineWidth,
        "line-opacity": lineOpacity,
      }}
    />
  )
}

/* ----------------------------- Ellipse overlay -------------------------- */

export function EllipseOverlay({
  center,
  semiMajorKm,
  semiMinorKm,
  rotationDeg = 0,
  color = "#f472b6",
  fillOpacity = 0.12,
  lineOpacity = 0.6,
  lineWidth = 1.2,
  visible = true,
}: {
  center: Coord
  semiMajorKm: number
  semiMinorKm: number
  rotationDeg?: number
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  lineWidth?: number
  visible?: boolean
}) {
  const rawId = useId()
  const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon>>(() => {
    if (semiMajorKm <= 0 || semiMinorKm <= 0) {
      return { type: "FeatureCollection", features: [] }
    }
    return {
      type: "FeatureCollection",
      features: [buildEllipse(center, semiMajorKm, semiMinorKm, rotationDeg)],
    }
  }, [center, semiMajorKm, semiMinorKm, rotationDeg])

  if (!visible) return null

  return (
    <MapGeoJSON
      id={`ellipse-${cleanId(rawId)}`}
      data={data}
      fillPaint={{
        "fill-color": color,
        "fill-opacity": fillOpacity,
      }}
      linePaint={{
        "line-color": color,
        "line-width": lineWidth,
        "line-opacity": lineOpacity,
      }}
    />
  )
}

/* ---------------------------- Polygon footprint ------------------------- */

export function PolygonFootprint({
  id,
  data,
  color = "#f97316",
  fillOpacity = 0.14,
  lineColor,
  lineOpacity = 0.65,
  lineWidth = 1.2,
  fillPaint,
  linePaint,
  visible = true,
  onClick,
}: {
  id?: string
  data: GeoJSON.FeatureCollection
  color?: string
  fillOpacity?: number
  lineColor?: string
  lineOpacity?: number
  lineWidth?: number
  fillPaint?: MapFillPaint | false
  linePaint?: MapLinePaint | false
  visible?: boolean
  onClick?: (event: {
    feature: GeoJSON.Feature
    longitude: number
    latitude: number
  }) => void
}) {
  const rawId = useId()
  if (
    !visible ||
    !data ||
    !Array.isArray(data.features) ||
    data.features.length === 0
  ) {
    return null
  }
  return (
    <MapGeoJSON
      id={id ?? `footprint-${cleanId(rawId)}`}
      data={data}
      fillPaint={
        fillPaint ??
        ({
          "fill-color": color,
          "fill-opacity": fillOpacity,
        } as MapFillPaint)
      }
      linePaint={
        linePaint ??
        ({
          "line-color": lineColor ?? color,
          "line-width": lineWidth,
          "line-opacity": lineOpacity,
        } as MapLinePaint)
      }
      onClick={onClick}
    />
  )
}

/* ----------------------------- Coverage area ---------------------------- */

export function CoverageArea({
  zones,
  color = "#f97316",
  fillOpacity = 0.07,
  lineOpacity = 0.45,
  lineWidth = 1,
  steps = 40,
  visible = true,
}: {
  zones: Array<{ name?: string; center: Coord; radiusKm: number }>
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  lineWidth?: number
  steps?: number
  visible?: boolean
}) {
  const rawId = useId()
  const data = useMemo<
    GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>
  >(() => {
    const buffers = zones
      .filter((zone) => zone.radiusKm > 0)
      .map((zone) =>
        buffer(point(zone.center), zone.radiusKm, {
          units: "kilometers",
          steps,
        })
      )
      .filter(
        (
          item
        ): item is GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> =>
          Boolean(item)
      )
    if (buffers.length === 0) {
      return { type: "FeatureCollection", features: [] }
    }
    const merged =
      buffers.length === 1
        ? buffers[0]
        : (union({ type: "FeatureCollection", features: buffers }) ??
          buffers[0])
    return {
      type: "FeatureCollection",
      features: merged ? [merged] : [],
    }
  }, [zones, steps])

  if (!visible || data.features.length === 0) return null

  return (
    <MapGeoJSON
      id={`coverage-area-${cleanId(rawId)}`}
      data={data}
      fillPaint={{
        "fill-color": color,
        "fill-opacity": fillOpacity,
      }}
      linePaint={{
        "line-color": color,
        "line-width": lineWidth,
        "line-opacity": lineOpacity,
      }}
    />
  )
}

/* --------------------------- Bearing visualization ---------------------- */

export function BearingVisualization({
  origin,
  bearingDeg,
  lengthKm,
  color = "#e9d5ff",
  lineWidth = 1.6,
  opacity = 0.9,
  label,
  visible = true,
}: {
  origin: Coord
  bearingDeg: number
  lengthKm: number
  color?: string
  lineWidth?: number
  opacity?: number
  label?: string
  visible?: boolean
}) {
  const rawId = useId()
  const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.LineString>>(() => {
    if (lengthKm <= 0) return { type: "FeatureCollection", features: [] }
    const tip = destination(origin, lengthKm, bearingDeg, {
      units: "kilometers",
    }).geometry.coordinates as Coord
    const head = Math.max(lengthKm * 0.09, 0.2)
    const left = destination(tip, head, bearingDeg + 150, {
      units: "kilometers",
    }).geometry.coordinates as Coord
    const right = destination(tip, head, bearingDeg - 150, {
      units: "kilometers",
    }).geometry.coordinates as Coord
    return {
      type: "FeatureCollection",
      features: [
        lineString([origin, tip]) as GeoJSON.Feature<GeoJSON.LineString>,
        lineString([tip, left]) as GeoJSON.Feature<GeoJSON.LineString>,
        lineString([tip, right]) as GeoJSON.Feature<GeoJSON.LineString>,
      ],
    }
  }, [origin, bearingDeg, lengthKm])

  const annotations = useMemo<MapAnnotation[]>(() => {
    if (!label || lengthKm <= 0) return []
    const tip = destination(origin, lengthKm, bearingDeg, {
      units: "kilometers",
    }).geometry.coordinates as Coord
    return [
      {
        id: `bearing-label-${cleanId(rawId)}`,
        coordinates: tip,
        label,
        tone: "info",
      },
    ]
  }, [label, lengthKm, origin, bearingDeg, rawId])

  if (!visible || data.features.length === 0) return null

  return (
    <>
      <MapGeoJSON
        id={`bearing-${cleanId(rawId)}`}
        data={data}
        fillPaint={false}
        linePaint={{
          "line-color": color,
          "line-width": lineWidth,
          "line-opacity": opacity,
        }}
      />
      {annotations.length > 0 ? (
        <AnnotationLayer annotations={annotations} />
      ) : null}
    </>
  )
}

/* -------------------------------- Radar sweep --------------------------- */

export function RadarSweep({
  center,
  radiusKm,
  color = "#38bdf8",
  sweepWidthDeg = 34,
  speedMs = 80,
  visible = true,
}: {
  center: Coord
  radiusKm: number
  color?: string
  sweepWidthDeg?: number
  speedMs?: number
  visible?: boolean
}) {
  const rawId = useId()
  const id = cleanId(rawId)
  const [angle, setAngle] = useState(0)

  useEffect(() => {
    if (!visible) return
    const timer = window.setInterval(
      () => {
        setAngle((value) => (value + 9) % 360)
      },
      Math.max(40, speedMs)
    )
    return () => window.clearInterval(timer)
  }, [visible, speedMs])

  const wedge = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon>>(() => {
    if (radiusKm <= 0) return { type: "FeatureCollection", features: [] }
    return {
      type: "FeatureCollection",
      features: [buildSector(center, radiusKm, angle, sweepWidthDeg, 14)],
    }
  }, [center, radiusKm, angle, sweepWidthDeg])

  if (!visible || radiusKm <= 0) return null

  return (
    <>
      <CircleOverlay
        id={`radar-ring-${id}`}
        center={center}
        radiusKm={radiusKm}
        color={color}
        fillOpacity={0.025}
        lineOpacity={0.35}
        lineWidth={1}
      />
      <MapGeoJSON
        id={`radar-sweep-${id}`}
        data={wedge}
        fillPaint={{
          "fill-color": color,
          "fill-opacity": 0.18,
        }}
        linePaint={{
          "line-color": color,
          "line-width": 0.8,
          "line-opacity": 0.55,
        }}
      />
    </>
  )
}

/* ------------------------------ Voronoi polygon ------------------------- */

export function VoronoiPolygon({
  points,
  color = "#38bdf8",
  fillOpacity = 0.04,
  lineColor = "#94a3b8",
  lineOpacity = 0.22,
  lineWidth = 0.7,
  visible = true,
}: {
  points: Coord[]
  color?: string
  fillOpacity?: number
  lineColor?: string
  lineOpacity?: number
  lineWidth?: number
  visible?: boolean
}) {
  const rawId = useId()
  const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon>>(() => {
    const unique = new Map<string, Coord>()
    for (const coordinate of points) {
      if (!Array.isArray(coordinate) || coordinate.length < 2) continue
      const [lon, lat] = coordinate
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
      unique.set(`${lon.toFixed(4)},${lat.toFixed(4)}`, coordinate)
    }
    const coords = [...unique.values()]
    if (coords.length < 3) return { type: "FeatureCollection", features: [] }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const [lon, lat] of coords) {
      minX = Math.min(minX, lon)
      maxX = Math.max(maxX, lon)
      minY = Math.min(minY, lat)
      maxY = Math.max(maxY, lat)
    }
    const pad = Math.max((maxX - minX) * 0.15, (maxY - minY) * 0.15, 0.5)
    const pointCollection: GeoJSON.FeatureCollection<GeoJSON.Point> = {
      type: "FeatureCollection",
      features: coords.map((coordinate) => ({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: coordinate },
      })),
    }
    try {
      const polygons = voronoi(pointCollection, {
        bbox: [minX - pad, minY - pad, maxX + pad, maxY + pad],
      })
      return {
        type: "FeatureCollection",
        features: polygons.features.filter(
          (feature): feature is GeoJSON.Feature<GeoJSON.Polygon> =>
            Boolean(feature.geometry)
        ),
      }
    } catch {
      return { type: "FeatureCollection", features: [] }
    }
  }, [points])

  if (!visible || data.features.length === 0) return null

  return (
    <MapGeoJSON
      id={`voronoi-${cleanId(rawId)}`}
      data={data}
      fillPaint={{
        "fill-color": color,
        "fill-opacity": fillOpacity,
      }}
      linePaint={{
        "line-color": lineColor,
        "line-width": lineWidth,
        "line-opacity": lineOpacity,
      }}
    />
  )
}

/* --------------------------- Coordinate circles ------------------------- */

export function CoordinateCircles({
  center,
  radiiKm,
  color = "#94a3b8",
  lineOpacity = 0.35,
  lineWidth = 0.8,
  showLabels = true,
  visible = true,
}: {
  center: Coord
  radiiKm: number[]
  color?: string
  lineOpacity?: number
  lineWidth?: number
  showLabels?: boolean
  visible?: boolean
}) {
  const rawId = useId()
  const id = cleanId(rawId)
  const lastBearing = 38

  const annotations = useMemo<MapAnnotation[]>(() => {
    if (!showLabels) return []
    return radiiKm
      .filter((radius) => radius > 0)
      .map((radius) => ({
        id: `coord-circle-label-${id}-${radius}`,
        coordinates: destination(center, radius, lastBearing, {
          units: "kilometers",
        }).geometry.coordinates as Coord,
        label: `${radius} km`,
        tone: "info" as const,
      }))
  }, [showLabels, radiiKm, center, id])

  if (!visible) return null

  return (
    <>
      {radiiKm
        .filter((radius) => radius > 0)
        .map((radius) => (
          <CircleOverlay
            key={`${id}-${radius}`}
            id={`coord-circle-${id}-${Math.round(radius * 100)}`}
            center={center}
            radiusKm={radius}
            color={color}
            fillOpacity={0}
            lineOpacity={lineOpacity}
            lineWidth={lineWidth}
            steps={72}
          />
        ))}
      {annotations.length > 0 ? (
        <AnnotationLayer annotations={annotations} />
      ) : null}
    </>
  )
}
