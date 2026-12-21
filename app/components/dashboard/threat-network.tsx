import { useEffect, useMemo, useRef, useState } from "react"
import { useRevalidator } from "react-router"

import {
  Map,
  MapArc,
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
  type LiveConnection,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"

export function ThreatNetwork({
  initialSnapshot,
}: {
  initialSnapshot: LiveSnapshot
}) {
  const mapRef = useRef<MapRef>(null)
  const markerClickAt = useRef(0)
  const revalidator = useRevalidator()
  const [snapshot, setSnapshot] = useState(initialSnapshot)
  const [filter, setFilter] = useState<CategoryFilter>("semua")
  const [showLinks, setShowLinks] = useState(true)
  const [showAllLabels, setShowAllLabels] = useState(false)
  const [criticalOnly, setCriticalOnly] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedConnection, setSelectedConnection] =
    useState<LiveConnection | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [intervalSeconds] = useState(60)

  useEffect(() => {
    setSnapshot(initialSnapshot)
  }, [initialSnapshot])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      if (revalidator.state === "idle") revalidator.revalidate()
    }, intervalSeconds * 1000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, intervalSeconds, revalidator])

  const refreshing = revalidator.state !== "idle"

  const refresh = () => {
    if (revalidator.state === "idle") revalidator.revalidate()
  }

  const filteredSignals = useMemo(() => {
    return snapshot.signals.filter((signal) => {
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
  }, [snapshot.signals, filter, criticalOnly])

  const mapSignals = useMemo(
    () => filteredSignals.filter(hasCoords),
    [filteredSignals]
  )

  const visibleConnectionIds = useMemo(
    () => new Set(mapSignals.map((signal) => signal.id)),
    [mapSignals]
  )

  const arcs = useMemo(() => {
    if (!showLinks) return []
    return snapshot.connections.filter((connection) =>
      visibleConnectionIds.has(connection.id.replace(/^(hub|city)-/, ""))
    )
  }, [snapshot.connections, visibleConnectionIds, showLinks])

  const selectedSignal =
    snapshot.signals.find((signal) => signal.id === selectedId) ?? null

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    return snapshot.signals
      .filter((signal) =>
        `${signal.title} ${signal.metric} ${signal.source} ${signal.detail} ${categoryLabel[signal.category]}`
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 6)
  }, [snapshot.signals, query])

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

  return (
    <div className="h-svh w-full">
      <div className="relative h-full w-full">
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

          {mapSignals.map((signal) => {
            const selected = selectedId === signal.id
            const labelVisible =
              showAllLabels ||
              selected ||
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
                  />
                </MarkerContent>
                <MarkerTooltip>
                  {signal.title} · {signal.metric}
                </MarkerTooltip>
              </MapMarker>
            )
          })}
        </Map>

        <MapControls
          mapRef={mapRef}
          showLinks={showLinks}
          showAllLabels={showAllLabels}
          criticalOnly={criticalOnly}
          onToggleLinks={() => setShowLinks((value) => !value)}
          onToggleLabels={() => setShowAllLabels((value) => !value)}
          onToggleCritical={() => setCriticalOnly((value) => !value)}
        />

        <MapSearch
          query={query}
          results={searchResults}
          onQueryChange={setQuery}
          onSelect={focusSignal}
        />

        <SelectionPanels
          signal={selectedSignal}
          connection={selectedConnection}
          onCloseSignal={() => setSelectedId(null)}
          onCloseConnection={() => setSelectedConnection(null)}
        />

        <AgentConsole
          snapshot={snapshot}
          filter={filter}
          onFilter={(value) => {
            setFilter(value)
            setSelectedId(null)
          }}
          onFocus={focusSignal}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      </div>
    </div>
  )
}
