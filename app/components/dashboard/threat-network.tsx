import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRevalidator } from "react-router"
import { X } from "lucide-react"

import {
  Map,
  MapArc,
  MapClusterLayer,
  MapGeoJSON,
  MapMarker,
  MarkerContent,
  MarkerTooltip,
} from "~/components/ui/map"
import type { MapArcDatum, MapRef } from "~/components/ui/map"
import { AgentConsole } from "~/components/dashboard/agent-console"
import type { CategoryFilter } from "~/components/dashboard/dashboard-types"
import { MapControls } from "~/components/dashboard/map-controls"
import { MapSearch } from "~/components/dashboard/map-search"
import { hasCoords, MarkerDot } from "~/components/dashboard/marker-dot"
import { SelectionPanels } from "~/components/dashboard/selection-panels"
import {
  categoryLabel,
  mergeLiveSnapshots,
  type LiveConnection,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"
import { buildImpactZones } from "~/lib/impact-zones"
import type { RedZonePlanData } from "~/lib/red-zones"

type AgentNewsState = {
  query: string
  items: LiveSignal[]
}

type PointProps = { id: string }

export function ThreatNetwork({
  initialSnapshot,
}: {
  initialSnapshot: LiveSnapshot
}) {
  const mapRef = useRef<MapRef>(null)
  const markerClickAt = useRef(0)
  const newsLoadingRef = useRef(false)
  const revalidator = useRevalidator()
  const [snapshot, setSnapshot] = useState(initialSnapshot)
  const [newsSnapshot, setNewsSnapshot] = useState<LiveSnapshot | null>(null)
  const [newsLoading, setNewsLoading] = useState(false)
  const [showNews, setShowNews] = useState(false)
  const [filter, setFilter] = useState<CategoryFilter>("semua")
  const [showLinks, setShowLinks] = useState(true)
  const [showZones, setShowZones] = useState(true)
  const [showAllLabels, setShowAllLabels] = useState(false)
  const [criticalOnly, setCriticalOnly] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedConnection, setSelectedConnection] =
    useState<LiveConnection | null>(null)
  const [agentNews, setAgentNews] = useState<AgentNewsState | null>(null)
  const [redZones, setRedZones] = useState<RedZonePlanData | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [intervalSeconds] = useState(60)

  useEffect(() => {
    setSnapshot(initialSnapshot)
  }, [initialSnapshot])

  // Muat berita hanya saat layer berita dibuka (lazy, tidak membebani peta awal).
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
      // Biarkan tetap kosong; pengguna bisa menekan toggle lagi.
    } finally {
      newsLoadingRef.current = false
      setNewsLoading(false)
    }
  }, [newsSnapshot])

  // Snapshot tampilan = inti yang selalu segar + berita lazy bila sudah dimuat.
  const displaySnapshot = useMemo(
    () => mergeLiveSnapshots(snapshot, newsSnapshot),
    [snapshot, newsSnapshot]
  )

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return
      if (revalidator.state === "idle") revalidator.revalidate()
    }, intervalSeconds * 1000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, intervalSeconds, revalidator])

  const refreshing = revalidator.state !== "idle"

  const refresh = () => {
    if (revalidator.state === "idle") revalidator.revalidate()
  }

  const filteredSignals = useMemo(() => {
    return displaySnapshot.signals.filter((signal) => {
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
  }, [displaySnapshot.signals, filter, criticalOnly, showNews])

  const mapSignals = useMemo(
    () => filteredSignals.filter(hasCoords),
    [filteredSignals]
  )

  // Marker DOM hanya untuk kategori ringan; penerbangan & berita memakai
  // layer WebGL terklaster supaya peta tetap mulus saat ratusan titik tampil.
  const domSignals = useMemo(
    () =>
      mapSignals.filter(
        (signal) =>
          signal.category !== "penerbangan" && signal.category !== "berita"
      ),
    [mapSignals]
  )

  const flightPoints = useMemo<
    GeoJSON.FeatureCollection<GeoJSON.Point, PointProps>
  >(() => ({
    type: "FeatureCollection",
    features: mapSignals
      .filter((signal) => signal.category === "penerbangan")
      .map((signal) => ({
        type: "Feature" as const,
        properties: { id: signal.id },
        geometry: {
          type: "Point" as const,
          coordinates: [signal.longitude as number, signal.latitude as number],
        },
      })),
  }), [mapSignals])

  const newsPoints = useMemo<
    GeoJSON.FeatureCollection<GeoJSON.Point, PointProps>
  >(() => ({
    type: "FeatureCollection",
    features: mapSignals
      .filter((signal) => signal.category === "berita")
      .map((signal) => ({
        type: "Feature" as const,
        properties: { id: signal.id },
        geometry: {
          type: "Point" as const,
          coordinates: [signal.longitude as number, signal.latitude as number],
        },
      })),
  }), [mapSignals])

  const searchIds = useMemo(
    () => new Set((agentNews?.items ?? []).map((signal) => signal.id)),
    [agentNews]
  )

  const pinnedSearchSignals = useMemo(() => {
    const snapshotIds = new Set(
      displaySnapshot.signals.map((signal) => signal.id)
    )
    return (agentNews?.items ?? []).filter(
      (signal) => hasCoords(signal) && !snapshotIds.has(signal.id)
    )
  }, [agentNews, displaySnapshot.signals])

  // Pisahkan marker pencarian yang koordinatnya sama (mis. banyak berita
  // Jakarta) dengan sebaran spiral kecil agar semuanya terlihat di peta.
  const searchMarkerPositions = useMemo(() => {
    const positions = new globalThis.Map<string, [number, number]>()
    const groups = new globalThis.Map<string, LiveSignal[]>()
    for (const signal of pinnedSearchSignals) {
      const key = `${(signal.longitude as number).toFixed(2)}:${(signal.latitude as number).toFixed(2)}`
      const list: LiveSignal[] = groups.get(key) ?? []
      list.push(signal)
      groups.set(key, list)
    }
    for (const group of groups.values()) {
      group.forEach((signal, index) => {
        const longitude = signal.longitude as number
        const latitude = signal.latitude as number
        if (group.length === 1) {
          positions.set(signal.id, [longitude, latitude])
          return
        }
        const angle = index * 2.399963
        const ring = 0.012 + Math.floor(index / 8) * 0.01
        positions.set(signal.id, [
          longitude + Math.cos(angle) * ring,
          latitude + Math.sin(angle) * ring,
        ])
      })
    }
    return positions
  }, [pinnedSearchSignals])

  const zoneData = useMemo<GeoJSON.FeatureCollection>(
    () => buildImpactZones([...mapSignals, ...pinnedSearchSignals]),
    [mapSignals, pinnedSearchSignals]
  )

  const visibleConnectionIds = useMemo(
    () => new Set(mapSignals.map((signal) => signal.id)),
    [mapSignals]
  )

  const arcs = useMemo(() => {
    if (!showLinks) return []
    return displaySnapshot.connections.filter((connection) =>
      visibleConnectionIds.has(connection.id.replace(/^(hub|city)-/, ""))
    )
  }, [displaySnapshot.connections, visibleConnectionIds, showLinks])

  const selectedSignal =
    [...(agentNews?.items ?? []), ...displaySnapshot.signals].find(
      (signal) => signal.id === selectedId
    ) ?? null

  // Tampilkan penanda khusus untuk sinyal terpilih dari layer terklaster.
  const selectedClusterSignal =
    selectedSignal &&
    (selectedSignal.category === "penerbangan" ||
      selectedSignal.category === "berita") &&
    hasCoords(selectedSignal)
      ? selectedSignal
      : null

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    return [...(agentNews?.items ?? []), ...displaySnapshot.signals]
      .filter((signal) =>
        `${signal.title} ${signal.metric} ${signal.source} ${signal.detail} ${categoryLabel[signal.category]}`
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 6)
  }, [agentNews, displaySnapshot.signals, query])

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
      plan.maxRadiusKm / (111 * Math.max(0.2, Math.cos((latitude * Math.PI) / 180)))
    mapRef.current?.fitBounds(
      [
        [longitude - lonDelta, latitude - latDelta],
        [longitude + lonDelta, latitude + latDelta],
      ],
      { padding: 80, maxZoom: 12.5, duration: 900 }
    )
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
      setShowNews(false)
      if (filter === "berita") setFilter("semua")
      return
    }
    setShowNews(true)
    void ensureNews()
  }

  const handleFilter = (value: CategoryFilter) => {
    setFilter(value)
    setSelectedId(null)
    if (value === "berita") {
      setShowNews(true)
      void ensureNews()
    }
  }

  return (
    <div className="flex h-svh w-full">
      <div className="relative h-full min-w-0 flex-1">
        <Map
          ref={mapRef}
          theme="dark"
          center={[118, -2.5]}
          zoom={4.2}
          className="h-full w-full"
        >
          {showLinks ? (
            <MapArc
              data={arcs as MapArcDatum[]}
              curvature={0.12}
              interactive
              onClick={(event) => {
                if (Date.now() - markerClickAt.current < 300) return
                const arc = arcs.find((item) => item.id === event.arc.id)
                if (arc) {
                  setSelectedConnection(arc)
                  setSelectedId(null)
                }
              }}
              paint={{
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
              }}
              hoverPaint={{ "line-width": 2.6, "line-opacity": 0.9 }}
            />
          ) : null}

          {showZones && zoneData.features.length > 0 ? (
            <MapGeoJSON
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
                "line-opacity": 0.55,
                "line-dasharray": [2, 2],
              }}
            />
          ) : null}

          {redZones ? (
            <MapGeoJSON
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
                "line-opacity": 0.75,
                "line-dasharray": [2, 2],
              }}
            />
          ) : null}

          {redZones ? (
            <MapMarker
              key={`redzone-${redZones.createdAt}`}
              longitude={redZones.center[0]}
              latitude={redZones.center[1]}
            >
              <MarkerContent>
                <div className="flex items-center gap-1.5 rounded-full border border-red-500/70 bg-red-950/90 px-2 py-0.5 text-[10px] font-medium text-red-100 shadow-lg">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-red-500" />
                  </span>
                  Zona merah · {redZones.hazard}
                </div>
              </MarkerContent>
              <MarkerTooltip>
                {redZones.title} · {redZones.basis}
              </MarkerTooltip>
            </MapMarker>
          ) : null}

          {flightPoints.features.length > 0 ? (
            <MapClusterLayer<PointProps>
              data={flightPoints}
              clusterMaxZoom={9}
              clusterRadius={44}
              clusterColors={["#8b5cf6", "#7c3aed", "#5b21b6"]}
              clusterThresholds={[12, 40]}
              pointColor="#a78bfa"
              onPointClick={handleClusterPointClick}
            />
          ) : null}

          {newsPoints.features.length > 0 ? (
            <MapClusterLayer<PointProps>
              data={newsPoints}
              clusterMaxZoom={11}
              clusterRadius={46}
              clusterColors={["#34d399", "#10b981", "#047857"]}
              clusterThresholds={[12, 40]}
              pointColor="#34d399"
              onPointClick={handleClusterPointClick}
            />
          ) : null}

          {selectedClusterSignal ? (
            <MapMarker
              key={`selected-${selectedClusterSignal.id}`}
              longitude={selectedClusterSignal.longitude}
              latitude={selectedClusterSignal.latitude}
              onClick={() => {
                setSelectedConnection(null)
              }}
            >
              <MarkerContent>
                <MarkerDot
                  signal={selectedClusterSignal}
                  selected
                  labelVisible
                  searchResult={searchIds.has(selectedClusterSignal.id)}
                />
              </MarkerContent>
              <MarkerTooltip>
                {selectedClusterSignal.title} · {selectedClusterSignal.metric}
              </MarkerTooltip>
            </MapMarker>
          ) : null}

          {domSignals.map((signal) => {
            const selected = selectedId === signal.id
            const searchMatch = searchIds.has(signal.id)
            const labelVisible =
              showAllLabels ||
              selected ||
              searchMatch ||
              signal.severity === "critical" ||
              signal.severity === "high"

            return (
              <MapMarker
                key={signal.id}
                longitude={signal.longitude}
                latitude={signal.latitude}
                onClick={() => {
                  markerClickAt.current = Date.now()
                  setSelectedId(signal.id)
                  setSelectedConnection(null)
                }}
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
                  {signal.title} · {signal.metric}
                </MarkerTooltip>
              </MapMarker>
            )
          })}

          {pinnedSearchSignals.map((signal) => {
            const selected = selectedId === signal.id
            const [displayLongitude, displayLatitude] =
              searchMarkerPositions.get(signal.id) ?? [
                signal.longitude as number,
                signal.latitude as number,
              ]
            return (
              <MapMarker
                key={`search-${signal.id}`}
                longitude={displayLongitude}
                latitude={displayLatitude}
                onClick={() => {
                  markerClickAt.current = Date.now()
                  setSelectedId(signal.id)
                  setSelectedConnection(null)
                }}
              >
                <MarkerContent>
                  <MarkerDot
                    signal={signal}
                    selected={selected}
                    labelVisible
                    searchResult
                  />
                </MarkerContent>
                <MarkerTooltip>
                  {signal.title} · {signal.source}
                </MarkerTooltip>
              </MapMarker>
            )
          })}
        </Map>

        {agentNews || redZones ? (
          <div className="pointer-events-none absolute top-12 left-1/2 z-20 flex max-w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 flex-col items-center gap-1.5">
            {redZones ? (
              <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-red-500/50 bg-red-950/90 py-1 pr-1 pl-3 text-[11px] text-red-100 shadow-md backdrop-blur">
                <span className="truncate">
                  Zona merah AI · {redZones.hazard} · {redZones.area} ·{" "}
                  {redZones.zones.length} lapis (estimasi)
                </span>
                <button
                  type="button"
                  onClick={() => setRedZones(null)}
                  aria-label="Hapus zona merah"
                  className="flex size-5 shrink-0 items-center justify-center rounded-full text-red-200/80 transition-colors hover:bg-red-500/20 hover:text-red-50"
                >
                  <X className="size-3" />
                </button>
              </div>
            ) : null}
            {agentNews ? (
              <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-border/70 bg-background/95 py-1 pr-1 pl-3 text-[11px] shadow-md backdrop-blur">
                <span className="truncate">
                  Hasil AI · “{agentNews.query}” ·{" "}
                  {agentNews.items.filter(hasCoords).length}/
                  {agentNews.items.length} berita terpetakan
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAgentNews(null)
                    setSelectedId(null)
                  }}
                  aria-label="Hapus hasil pencarian berita"
                  className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        <MapControls
          mapRef={mapRef}
          showLinks={showLinks}
          showNews={showNews}
          newsLoading={newsLoading}
          showZones={showZones}
          showAllLabels={showAllLabels}
          criticalOnly={criticalOnly}
          onToggleLinks={() => setShowLinks((value) => !value)}
          onToggleNews={toggleNewsLayer}
          onToggleZones={() => setShowZones((value) => !value)}
          onToggleLabels={() => setShowAllLabels((value) => !value)}
          onToggleCritical={() => setCriticalOnly((value) => !value)}
        />

        <MapSearch
          query={query}
          results={searchResults}
          onQueryChange={setQuery}
          onSelect={focusSignal}
        />

        <AgentConsole
          snapshot={displaySnapshot}
          filter={filter}
          onFilter={handleFilter}
          onFocus={focusSignal}
          onNewsResults={handleAgentNews}
          onRedZones={handleRedZones}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      </div>

      <SelectionPanels
        signal={selectedSignal}
        connection={selectedConnection}
        onCloseSignal={() => setSelectedId(null)}
        onCloseConnection={() => setSelectedConnection(null)}
      />
    </div>
  )
}
