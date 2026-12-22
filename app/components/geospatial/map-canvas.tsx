import { forwardRef, useEffect, useMemo, type ComponentProps } from "react"
import { circle, lineString } from "@turf/turf"
import type * as GeoJSON from "geojson"

import {
  Map,
  MapGeoJSON,
  MapMarker,
  MarkerContent,
  MarkerTooltip,
  useMap,
  type MapProps,
  type MapRef,
} from "~/components/ui/map"
import type { BasemapMode } from "~/components/geospatial/store"
import { MarkerDot } from "~/components/dashboard/marker-dot"
import type { LiveSignal } from "~/lib/live-types"

export type MapViewProps = Omit<MapProps, "theme" | "blank"> & {
  basemap?: BasemapMode
}

export const MapView = forwardRef<MapRef, MapViewProps>(function MapView(
  { basemap = "dark", children, ...props },
  ref
) {
  return (
    <Map
      ref={ref}
      theme={basemap === "light" ? "light" : "dark"}
      blank={basemap === "satellite" || basemap === "light"}
      {...props}
    >
      <OsmTileLayer visible={basemap === "light"} />
      {children}
    </Map>
  )
})

const OSM_SOURCE = "osm-original"
const OSM_LAYER = "osm-original-layer"

export function OsmTileLayer({ visible }: { visible: boolean }) {
  const { map, isLoaded } = useMap()

  useEffect(() => {
    if (!isLoaded || !map) return

    try {
      if (visible) {
        if (!map.getSource(OSM_SOURCE)) {
          map.addSource(OSM_SOURCE, {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          })
        }
        if (!map.getLayer(OSM_LAYER)) {
          const layers = map.getStyle()?.layers ?? []
          const beforeId =
            layers.find(
              (layer) => layer.id !== OSM_LAYER && layer.type !== "background"
            )?.id ?? layers.find((layer) => layer.type === "background")?.id
          map.addLayer(
            {
              id: OSM_LAYER,
              type: "raster",
              source: OSM_SOURCE,
            },
            beforeId
          )
        } else {
          map.setLayoutProperty(OSM_LAYER, "visibility", "visible")
        }
      } else if (map.getLayer(OSM_LAYER)) {
        map.setLayoutProperty(OSM_LAYER, "visibility", "none")
      }
    } catch {
      // Abaikan jika style belum siap
    }
  }, [map, isLoaded, visible])

  return null
}

const SATELLITE_SOURCE = "satellite-imagery"
const SATELLITE_LAYER = "satellite-imagery-layer"

export function SatelliteTileLayer({ visible }: { visible: boolean }) {
  const { map, isLoaded } = useMap()

  useEffect(() => {
    if (!isLoaded || !map || !visible) return

    try {
      if (!map.getSource(SATELLITE_SOURCE)) {
        map.addSource(SATELLITE_SOURCE, {
          type: "raster",
          tiles: [
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          ],
          tileSize: 256,
          attribution: "© Esri, Maxar, Earthstar Geographics",
        })
      }
      if (!map.getLayer(SATELLITE_LAYER)) {
        const layers = map.getStyle()?.layers ?? []
        const beforeId =
          layers.find(
            (layer) =>
              layer.id !== SATELLITE_LAYER && layer.type !== "background"
          )?.id ?? layers.find((layer) => layer.type === "background")?.id
        map.addLayer(
          {
            id: SATELLITE_LAYER,
            type: "raster",
            source: SATELLITE_SOURCE,
            paint: {
              "raster-opacity": 1,
              "raster-saturation": -0.18,
              "raster-contrast": 0.08,
              "raster-brightness-max": 0.92,
            },
          },
          beforeId
        )
      }
    } catch {}

    return () => {
      try {
        if (map.getLayer(SATELLITE_LAYER)) map.removeLayer(SATELLITE_LAYER)
        if (map.getSource(SATELLITE_SOURCE)) map.removeSource(SATELLITE_SOURCE)
      } catch {}
    }
  }, [isLoaded, map, visible])

  return null
}

type MapGeoJSONProps = ComponentProps<typeof MapGeoJSON>

export function PolygonOverlay(props: MapGeoJSONProps) {
  const { data } = props
  if (typeof data !== "string") {
    if (
      !data ||
      data.type !== "FeatureCollection" ||
      data.features.length === 0
    ) {
      return null
    }
  }
  return <MapGeoJSON {...props} />
}

export function CircleOverlay({
  id,
  center,
  radiusKm,
  color = "#f97316",
  fillOpacity = 0.12,
  lineOpacity = 0.6,
  lineWidth = 1.4,
  lineDasharray,
  steps = 64,
  interactive = false,
  onClick,
}: {
  id: string
  center: [number, number]
  radiusKm: number
  color?: string
  fillOpacity?: number
  lineOpacity?: number
  lineWidth?: number
  lineDasharray?: number[]
  steps?: number
  interactive?: boolean
  onClick?: MapGeoJSONProps["onClick"]
}) {
  const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon>>(() => {
    const feature = circle(center, Math.max(radiusKm, 0.05), {
      steps,
      units: "kilometers",
    })
    return {
      type: "FeatureCollection",
      features: [feature as GeoJSON.Feature<GeoJSON.Polygon>],
    }
  }, [center, radiusKm, steps])

  return (
    <MapGeoJSON
      id={id}
      data={data}
      interactive={interactive}
      onClick={onClick}
      fillPaint={{
        "fill-color": color,
        "fill-opacity": fillOpacity,
      }}
      linePaint={{
        "line-color": color,
        "line-width": lineWidth,
        "line-opacity": lineOpacity,
        ...(lineDasharray ? { "line-dasharray": lineDasharray } : {}),
      }}
    />
  )
}

export function RouteOverlay({
  id,
  coordinates,
  color = "#38bdf8",
  width = 1.6,
  opacity = 0.8,
  dasharray,
}: {
  id: string
  coordinates: Array<[number, number]>
  color?: string
  width?: number
  opacity?: number
  dasharray?: number[]
}) {
  const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.LineString>>(() => {
    if (coordinates.length < 2) {
      return { type: "FeatureCollection", features: [] }
    }
    const feature = lineString(coordinates)
    return {
      type: "FeatureCollection",
      features: [feature as GeoJSON.Feature<GeoJSON.LineString>],
    }
  }, [coordinates])

  if (coordinates.length < 2) return null

  return (
    <MapGeoJSON
      id={id}
      data={data}
      fillPaint={false}
      linePaint={{
        "line-color": color,
        "line-width": width,
        "line-opacity": opacity,
        ...(dasharray ? { "line-dasharray": dasharray } : {}),
      }}
    />
  )
}

export function MarkerLayer({
  signals,
  selectedId,
  onSelect,
  showAllLabels = false,
  searchIds,
  positions,
  forceLabels = false,
  forceSearch = false,
}: {
  signals: LiveSignal[]
  selectedId: string | null
  onSelect: (signal: LiveSignal) => void
  showAllLabels?: boolean
  searchIds?: Set<string>
  positions?: Map<string, [number, number]>
  forceLabels?: boolean
  forceSearch?: boolean
}) {
  return (
    <>
      {signals.map((signal) => {
        if (signal.longitude === null || signal.latitude === null) return null
        const [longitude, latitude] = positions?.get(signal.id) ?? [
          signal.longitude,
          signal.latitude,
        ]
        const selected = selectedId === signal.id
        const searchMatch = forceSearch || (searchIds?.has(signal.id) ?? false)

        const labelVisible =
          forceLabels || showAllLabels || selected || searchMatch

        return (
          <MapMarker
            key={`${forceSearch ? "search-" : ""}${signal.id}`}
            longitude={longitude}
            latitude={latitude}
            onClick={() => onSelect(signal)}
          >
            <MarkerContent>
              <MarkerDot
                signal={signal}
                selected={selected}
                labelVisible={labelVisible}
                searchResult={searchMatch}
              />
            </MarkerContent>
            <MarkerTooltip>
              {signal.title} · {forceSearch ? signal.source : signal.metric}
            </MarkerTooltip>
          </MapMarker>
        )
      })}
    </>
  )
}
