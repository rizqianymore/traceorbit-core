import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRevalidator } from "react-router"
import { X } from "lucide-react"
import { distance } from "@turf/turf"

import { MapClusterLayer } from "~/components/ui/map"
import { Button } from "~/components/ui/button"
import { useIsMobile } from "~/hooks/use-mobile"
import { useLiveStream } from "~/hooks/use-live-stream"
import type { MapRef } from "~/components/ui/map"
import type { AgentMapFocus } from "~/lib/map-focus"
import { AgentConsole } from "~/components/dashboard/agent-console"
import type { CategoryFilter } from "~/components/dashboard/dashboard-types"
import { MapControls } from "~/components/dashboard/map-controls"
import { MapSearch } from "~/components/dashboard/map-search"
import { hasCoords } from "~/components/dashboard/marker-dot"
import { SelectionPanels } from "~/components/dashboard/selection-panels"
import {
  AnnotationLayer,
  buildAutoOverlayPlan,
  ConnectionLines,
  CoordinateGrid,
  GeoFence,
  LayerSidebar,
  MapView,
  MarkerLayer,
  PolygonOverlay,
  RadiusZone,
  RoutePath,
  AiOverlays,
  getOverlayBounds,
  getOverlayCenter,
  SatelliteTileLayer,
  useGeoLayerStore,
  type TacticalOverlay,
} from "~/components/geospatial"
import {
  categoryColor,
  categoryLabel,
  mergeLiveSnapshots,
  severityWeight,
  type LiveConnection,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"
import { buildImpactZones, impactRadiusKm } from "~/lib/impact-zones"
import type { RedZonePlanData } from "~/lib/red-zones"

type AgentNewsState = {
  query: string
  items: LiveSignal[]
}

type PointProps = { id: string; color?: string }

export function ThreatNetwork({
  initialSnapshot,
}: {
  initialSnapshot: LiveSnapshot
}) {
  const mapRef = useRef<MapRef>(null)
  const markerClickAt = useRef(0)
  const newsLoadingRef = useRef(false)
  const isMobile = useIsMobile()
  const revalidator = useRevalidator()
  const geo = useGeoLayerStore()
  const [snapshot, setSnapshot] = useState(initialSnapshot)
  const [newsSnapshot, setNewsSnapshot] = useState<LiveSnapshot | null>(null)
  const [newsLoading, setNewsLoading] = useState(false)
  const [filter, setFilter] = useState<CategoryFilter>("semua")
  const [aiOverlays, setAiOverlays] = useState<TacticalOverlay[]>([])
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedConnection, setSelectedConnection] =
    useState<LiveConnection | null>(null)
  const [agentNews, setAgentNews] = useState<AgentNewsState | null>(null)
  const [redZones, setRedZones] = useState<RedZonePlanData | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [intervalSeconds] = useState(60)

  const handleStreamSnapshot = useCallback((next: LiveSnapshot) => {
    setSnapshot(next)
  }, [])
  const { connected: streamConnected } = useLiveStream<LiveSnapshot>({
    kind: "live",
    enabled: autoRefresh,
    onSnapshot: handleStreamSnapshot,
  })

  useEffect(() => {
    setSnapshot(initialSnapshot)
  }, [initialSnapshot])

  const ensureNews = useCallback(async () => {
    if (newsSnapshot || newsLoadingRef.current) return
    newsLoadingRef.current = true
    setNewsLoading(true)
    try {
      const response = await fetch("/api/live?news=1")
      if (!response.ok) throw new Error("Gagal memuat berita")
      const data = (await response.json()) as { snapshot?: LiveSnapshot }
      if (data.snapshot) setNewsSnapshot(data.snapshot)
    } catch {
    } finally {
      newsLoadingRef.current = false
      setNewsLoading(false)
    }
  }, [newsSnapshot])

  useEffect(() => {
    if (!geo.showNews || newsSnapshot) return
    void ensureNews()
  }, [geo.showNews, newsSnapshot, ensureNews])

  const displaySnapshot = useMemo(
    () => mergeLiveSnapshots(snapshot, newsSnapshot),
    [snapshot, newsSnapshot]
  )

  useEffect(() => {
    if (!autoRefresh || streamConnected) return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return
      if (revalidator.state === "idle") revalidator.revalidate()
    }, intervalSeconds * 1000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, intervalSeconds, revalidator, streamConnected])

  const refreshing = revalidator.state !== "idle"

  const refresh = () => {
    if (revalidator.state === "idle") revalidator.revalidate()
  }

  const { hiddenCategories, showNews, criticalOnly, showLinks } = geo

  const filteredSignals = useMemo(() => {
    return displaySnapshot.signals.filter((signal) => {
      if (hiddenCategories.includes(signal.category)) return false
      if (signal.category === "berita" && !showNews) return false
      if (filter !== "semua" && signal.category !== filter) return false
      if (
        criticalOnly &&
        signal.severity !== "critical" &&
        signal.severity !== "high"
      ) {
        return false
      }
      return true
    })
  }, [
    displaySnapshot.signals,
    filter,
    criticalOnly,
    showNews,
    hiddenCategories,
  ])

  const mapSignals = useMemo(
    () => filteredSignals.filter(hasCoords),
    [filteredSignals]
  )

  const domSignals = useMemo(
    () =>
      mapSignals.filter(
        (signal) =>
          signal.category !== "penerbangan" && signal.category !== "berita"
      ),
    [mapSignals]
  )

  const clusteredPoints = useMemo<
    GeoJSON.FeatureCollection<GeoJSON.Point, PointProps>
  >(
    () => ({
      type: "FeatureCollection",
      features: mapSignals
        .filter(
          (signal) =>
            (signal.category === "penerbangan" ||
              signal.category === "berita") &&
            signal.longitude !== null &&
            signal.latitude !== null
        )
        .map((signal) => ({
          type: "Feature" as const,
          properties: {
            id: signal.id,
            color: categoryColor[signal.category],
          },
          geometry: {
            type: "Point" as const,
            coordinates: [
              signal.longitude as number,
              signal.latitude as number,
            ],
          },
        })),
    }),
    [mapSignals]
  )

  const searchIds = useMemo(
    () => new Set((agentNews?.items ?? []).map((signal) => signal.id)),
    [agentNews]
  )

  const pinnedSearchSignals = useMemo(() => {
    const snapshotIds = new Set(
      displaySnapshot.signals.map((signal) => signal.id)
    )
    const raw = (agentNews?.items ?? []).filter(
      (signal) => hasCoords(signal) && !snapshotIds.has(signal.id)
    )

    const byRegion = new globalThis.Map<
      string,
      LiveSignal & { longitude: number; latitude: number }
    >()
    for (const signal of raw) {
      if (!hasCoords(signal)) continue
      const key = `${signal.longitude.toFixed(1)}:${signal.latitude.toFixed(1)}`
      const existing = byRegion.get(key)
      if (
        !existing ||
        severityWeight[signal.severity] < severityWeight[existing.severity]
      ) {
        byRegion.set(key, signal)
      }
    }
    return [...byRegion.values()]
  }, [agentNews, displaySnapshot.signals])

  const searchMarkerPositions = useMemo(() => {
    const positions = new globalThis.Map<string, [number, number]>()
    for (const signal of pinnedSearchSignals) {
      positions.set(signal.id, [signal.longitude, signal.latitude])
    }
    return positions
  }, [pinnedSearchSignals])

  const zoneData = useMemo<GeoJSON.FeatureCollection>(
    () => buildImpactZones([...mapSignals, ...pinnedSearchSignals], 8),
    [mapSignals, pinnedSearchSignals]
  )

  const visibleConnectionIds = useMemo(
    () => new Set(mapSignals.map((signal) => signal.id)),
    [mapSignals]
  )

  const arcs = useMemo(() => {
    const visible = displaySnapshot.connections.filter((connection) =>
      visibleConnectionIds.has(connection.id.replace(/^(hub|city)-/, ""))
    )
    if (selectedConnection) return [selectedConnection]
    if (selectedId) {
      const related = visible.filter((connection) =>
        connection.id.endsWith(selectedId)
      )
      if (related.length > 0) return related.slice(0, 3)
    }
    return visible
      .filter(
        (connection) =>
          connection.severity === "critical" || connection.severity === "high"
      )
      .sort((a, b) => severityWeight[a.severity] - severityWeight[b.severity])
      .slice(0, 8)
  }, [
    displaySnapshot.connections,
    visibleConnectionIds,
    selectedConnection,
    selectedId,
  ])

  const allSignals = useMemo(
    () => [...(agentNews?.items ?? []), ...displaySnapshot.signals],
    [agentNews, displaySnapshot.signals]
  )

  const selectedSignal =
    allSignals.find((signal) => signal.id === selectedId) ?? null

  const selectedClusterSignal =
    selectedSignal &&
    (selectedSignal.category === "penerbangan" ||
      selectedSignal.category === "berita") &&
    hasCoords(selectedSignal)
      ? selectedSignal
      : null

  const selectedRadiusKm = selectedSignal
    ? (impactRadiusKm(selectedSignal) ?? 25)
    : null
  const selectedHasRadius = selectedSignal
    ? impactRadiusKm(selectedSignal) !== null
    : false

  const nearestRelated = useMemo(() => {
    if (
      !selectedSignal ||
      selectedSignal.longitude === null ||
      selectedSignal.latitude === null
    ) {
      return null
    }
    const origin: [number, number] = [
      selectedSignal.longitude,
      selectedSignal.latitude,
    ]
    let best: LiveSignal | null = null
    let bestKm = Number.POSITIVE_INFINITY
    for (const signal of displaySnapshot.signals) {
      if (
        signal.id === selectedSignal.id ||
        signal.longitude === null ||
        signal.latitude === null
      ) {
        continue
      }
      const km = distance(origin, [signal.longitude, signal.latitude], {
        units: "kilometers",
      })
      if (km < bestKm) {
        bestKm = km
        best = signal
      }
    }
    if (!best || bestKm > 250) return null
    return best
  }, [displaySnapshot.signals, selectedSignal])

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    return allSignals
      .filter((signal) =>
        `${signal.title} ${signal.metric} ${signal.source} ${signal.detail} ${categoryLabel[signal.category]}`
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 6)
  }, [allSignals, query])

  const handleClusterPointClick = useCallback(
    (feature: GeoJSON.Feature<GeoJSON.Point, PointProps>) => {
      const id = feature.properties?.id
      if (!id) return
      markerClickAt.current = Date.now()
      setSelectedId(id)
      setSelectedConnection(null)
    },
    []
  )

  const handleRedZones = useCallback((plan: RedZonePlanData) => {
    setRedZones(plan)
    const [longitude, latitude] = plan.center
    const latDelta = plan.maxRadiusKm / 111
    const lonDelta =
      plan.maxRadiusKm /
      (111 * Math.max(0.2, Math.cos((latitude * Math.PI) / 180)))
    mapRef.current?.fitBounds(
      [
        [longitude - lonDelta, latitude - latDelta],
        [longitude + lonDelta, latitude + latDelta],
      ],
      { padding: 80, maxZoom: 12.5, duration: 900 }
    )
  }, [])

  const handleMapFocus = useCallback((focus: AgentMapFocus) => {
    mapRef.current?.flyTo({
      center: focus.center,
      zoom: Math.min(Math.max(focus.zoom, 3), 12),
      duration: 950,
    })
  }, [])

  const handleAgentNews = (payload: {
    query: string
    news: LiveSignal[]
    focusId: string | null
  }) => {
    setAgentNews({ query: payload.query, items: payload.news })
    const withCoords = payload.news.filter(hasCoords)
    const focusTarget =
      withCoords.find((signal) => signal.id === payload.focusId) ??
      withCoords[0]
    if (!focusTarget) return
    if (withCoords.length > 1) {
      const lons = withCoords.map((signal) => signal.longitude as number)
      const lats = withCoords.map((signal) => signal.latitude as number)
      const minLon = Math.min(...lons)
      const maxLon = Math.max(...lons)
      const minLat = Math.min(...lats)
      const maxLat = Math.max(...lats)
      const spread = Math.max(maxLon - minLon, maxLat - minLat)
      if (spread > 0.05) {
        mapRef.current?.fitBounds(
          [
            [minLon, minLat],
            [maxLon, maxLat],
          ],
          { padding: 90, maxZoom: 7.5, duration: 850 }
        )
        return
      }
    }
    mapRef.current?.flyTo({
      center: [focusTarget.longitude as number, focusTarget.latitude as number],
      zoom: 7.2,
      duration: 900,
    })
  }

  const focusSignal = (signal: LiveSignal) => {
    setSelectedId(signal.id)
    setSelectedConnection(null)
    if (signal.longitude !== null && signal.latitude !== null) {
      mapRef.current?.flyTo({
        center: [signal.longitude, signal.latitude],
        zoom: signal.category === "penerbangan" ? 8.5 : 9.5,
        duration: 900,
      })
    }
    setQuery("")
  }

  const toggleNewsLayer = () => {
    if (showNews) {
      geo.toggleNews()
      if (filter === "berita") setFilter("semua")
      return
    }
    geo.toggleNews()
    void ensureNews()
  }

  const handleFilter = (value: CategoryFilter) => {
    setFilter(value)
    setSelectedId(null)
    if (value !== "semua" && hiddenCategories.includes(value)) {
      geo.toggleCategory(value)
    }
    if (value === "berita" && !showNews) {
      geo.toggleNews()
      void ensureNews()
    }
  }

  const selectSignal = (signal: LiveSignal) => {
    markerClickAt.current = Date.now()
    setSelectedId(signal.id)
    setSelectedConnection(null)
  }

  const selectConnection = (connection: LiveConnection) => {
    if (Date.now() - markerClickAt.current < 300) return
    setSelectedConnection(connection)
    setSelectedId(null)
  }

  const showRedZones = geo.showRedZones
  const selectedCoords =
    selectedSignal && hasCoords(selectedSignal) ? selectedSignal : null
  const nearestCoords =
    nearestRelated && hasCoords(nearestRelated) ? nearestRelated : null

  const autoPlan = useMemo(
    () =>
      buildAutoOverlayPlan({
        selected: selectedSignal,
        hasRedZone: Boolean(redZones),
        filter,
      }),
    [selectedSignal, redZones, filter]
  )

  const applyOverlayPlan = geo.applyOverlayPlan
  const autoLayers = geo.autoLayers
  const setLayerSidebarOpen = geo.setLayerSidebarOpen
  useEffect(() => {
    if (!autoLayers) return
    applyOverlayPlan(autoPlan)
  }, [autoLayers, applyOverlayPlan, autoPlan])

  useEffect(() => {
    if (isMobile) setLayerSidebarOpen(false)
  }, [isMobile, setLayerSidebarOpen])

  return (
    <div className="relative flex h-full w-full overflow-hidden">
      {geo.layerSidebarOpen ? (
        <>
          <button
            type="button"
            aria-label="Tutup panel layer"
            onClick={() => setLayerSidebarOpen(false)}
            className="absolute inset-0 z-40 bg-black/50 md:hidden"
          />
          <LayerSidebar
            snapshot={displaySnapshot}
            newsLoading={newsLoading}
            onToggleNews={toggleNewsLayer}
            redZones={redZones}
            zoneCount={zoneData.features.length}
          />
        </>
      ) : null}

      <AgentConsole
        snapshot={displaySnapshot}
        filter={filter}
        onFilter={handleFilter}
        onFocus={focusSignal}
        onNewsResults={handleAgentNews}
        onRedZones={handleRedZones}
        onOverlays={(overlays) => {
          setAiOverlays(overlays)
          if (overlays.length === 0) return
          const bounds = getOverlayBounds(overlays)
          if (bounds) {
            const [[minLon, minLat], [maxLon, maxLat]] = bounds
            if (maxLon - minLon > 0.02 || maxLat - minLat > 0.02) {
              mapRef.current?.fitBounds(bounds, {
                padding: 90,
                maxZoom: 8.5,
                duration: 950,
              })
              return
            }
          }
          const center = getOverlayCenter(overlays[0])
          if (center) {
            mapRef.current?.flyTo({
              center,
              zoom: 6.2,
              duration: 900,
            })
          }
        }}
        onMapFocus={handleMapFocus}
        onRefresh={refresh}
        refreshing={refreshing}
      />

      <div className="relative h-full min-w-0 flex-1">
        <MapView
          ref={mapRef}
          basemap={geo.basemap}
          center={[118, -2.5]}
          zoom={4.2}
          className="h-full w-full"
        >
          <SatelliteTileLayer visible={geo.basemap === "satellite"} />
          <AiOverlays overlays={aiOverlays} />

          <ConnectionLines
            connections={arcs}
            visible={showLinks}
            onClick={selectConnection}
          />

          {geo.showZones && zoneData.features.length > 0 ? (
            <PolygonOverlay
              id="zona-terdampak"
              data={zoneData}
              fillPaint={{
                "fill-color": ["get", "color"],
                "fill-opacity": [
                  "case",
                  ["==", ["get", "severity"], "critical"],
                  0.22,
                  ["==", ["get", "severity"], "high"],
                  0.15,
                  0.09,
                ],
              }}
              linePaint={{
                "line-color": ["get", "color"],
                "line-width": [
                  "case",
                  ["==", ["get", "severity"], "critical"],
                  1.6,
                  1,
                ],
                "line-opacity": 0.6,
              }}
            />
          ) : null}

          {redZones && showRedZones ? (
            <PolygonOverlay
              id="zona-merah-ai"
              data={redZones.features}
              fillPaint={{
                "fill-color": ["get", "color"],
                "fill-opacity": ["get", "fillOpacity"],
              }}
              linePaint={{
                "line-color": "#ef4444",
                "line-width": [
                  "case",
                  ["==", ["get", "ring"], 1],
                  2.2,
                  ["==", ["get", "ring"], 2],
                  1.4,
                  0.9,
                ],
                "line-opacity": 0.78,
              }}
            />
          ) : null}

          <CoordinateGrid visible={geo.showGrid} />

          {selectedCoords && selectedRadiusKm !== null && geo.showRadius ? (
            <RadiusZone
              center={[selectedCoords.longitude, selectedCoords.latitude]}
              radiusKm={selectedRadiusKm}
              color={selectedHasRadius ? "#a78bfa" : "#60a5fa"}
              label={
                selectedHasRadius
                  ? `Radius terdampak ± ${selectedRadiusKm} km`
                  : `Radius analisis ${selectedRadiusKm} km`
              }
            />
          ) : null}

          {selectedCoords && selectedRadiusKm !== null && geo.showFences ? (
            <GeoFence
              center={[selectedCoords.longitude, selectedCoords.latitude]}
              radiusKm={selectedRadiusKm * 1.05}
              label={`Batas pantau ± ${Math.round(selectedRadiusKm * 1.05)} km`}
            />
          ) : null}

          {redZones && showRedZones && geo.showFences ? (
            <GeoFence
              center={redZones.center}
              radiusKm={redZones.maxRadiusKm * 1.02}
              color="#ef4444"
            />
          ) : null}

          {selectedCoords && nearestCoords && showLinks ? (
            <RoutePath
              id="relasi-terdekat"
              coordinates={[
                [selectedCoords.longitude, selectedCoords.latitude],
                [nearestCoords.longitude, nearestCoords.latitude],
              ]}
              color="#38bdf8"
            />
          ) : null}

          {redZones && showRedZones ? (
            <AnnotationLayer
              annotations={[
                {
                  id: `redzone-${redZones.createdAt}`,
                  coordinates: redZones.center,
                  label: `Zona merah · ${redZones.hazard}`,
                  tone: "danger",
                  pulse: true,
                  tooltip: `${redZones.title} · ${redZones.basis}`,
                },
              ]}
            />
          ) : null}

          {clusteredPoints.features.length > 0 ? (
            <MapClusterLayer<PointProps>
              data={clusteredPoints}
              clusterMaxZoom={10}
              clusterRadius={26}
              clusterColors={["#6366f1", "#4f46e5", "#3730a3"]}
              clusterThresholds={[8, 24]}
              pointColor="#818cf8"
              colorProperty="color"
              onPointClick={handleClusterPointClick}
            />
          ) : null}

          {selectedClusterSignal ? (
            <MarkerLayer
              signals={[selectedClusterSignal]}
              selectedId={selectedId}
              onSelect={selectSignal}
              searchIds={searchIds}
              forceLabels
            />
          ) : null}

          <MarkerLayer
            signals={domSignals}
            selectedId={selectedId}
            onSelect={selectSignal}
            showAllLabels={geo.showAllLabels}
            searchIds={searchIds}
          />

          <MarkerLayer
            signals={pinnedSearchSignals}
            selectedId={selectedId}
            onSelect={selectSignal}
            searchIds={searchIds}
            positions={searchMarkerPositions}
            forceSearch
          />
        </MapView>

        {agentNews || (redZones && showRedZones) ? (
          <div className="pointer-events-none absolute top-12 left-1/2 z-20 flex max-w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 flex-col items-center gap-1.5 max-md:top-28 max-md:right-12 max-md:left-3 max-md:max-w-none max-md:translate-x-0 max-md:items-stretch">
            {redZones && showRedZones ? (
              <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-md border border-destructive/50 bg-background py-1 pr-1 pl-3 text-xs text-foreground">
                <span className="truncate">
                  Zona merah AI · {redZones.hazard} · {redZones.area} ·{" "}
                  {redZones.zones.length} lapis (estimasi)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setRedZones(null)}
                  aria-label="Hapus zona merah"
                  className="shrink-0 rounded-md"
                >
                  <X className="size-3" />
                </Button>
              </div>
            ) : null}
            {agentNews ? (
              <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-md border border-border bg-background py-1 pr-1 pl-3 text-xs text-foreground">
                <span className="truncate">
                  Hasil AI · “{agentNews.query}” ·{" "}
                  {agentNews.items.filter(hasCoords).length}/
                  {agentNews.items.length} berita terpetakan
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setAgentNews(null)
                    setSelectedId(null)
                  }}
                  aria-label="Hapus hasil pencarian berita"
                  className="shrink-0 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        <MapControls
          mapRef={mapRef}
          layerSidebarOpen={geo.layerSidebarOpen}
          onToggleLayerSidebar={() =>
            setLayerSidebarOpen(!geo.layerSidebarOpen)
          }
          showLinks={showLinks}
          showNews={showNews}
          newsLoading={newsLoading}
          showZones={geo.showZones}
          showAllLabels={geo.showAllLabels}
          criticalOnly={criticalOnly}
          onToggleLinks={geo.toggleLinks}
          onToggleNews={toggleNewsLayer}
          onToggleZones={geo.toggleZones}
          onToggleLabels={geo.toggleAllLabels}
          onToggleCritical={geo.toggleCriticalOnly}
        />

        <MapSearch
          query={query}
          results={searchResults}
          onQueryChange={setQuery}
          onSelect={focusSignal}
        />
      </div>

      <SelectionPanels
        signal={selectedSignal}
        connection={selectedConnection}
        signals={allSignals}
        onSelectSignal={focusSignal}
        onCloseSignal={() => setSelectedId(null)}
        onCloseConnection={() => setSelectedConnection(null)}
      />
    </div>
  )
}
