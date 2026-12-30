import { useEffect, useMemo, useRef, useState } from "react"

import { DEMO_QUAKES, type DemoQuake } from "~/lib/demo-quakes"

type Props = { visible: boolean }

type Ring = Array<[number, number]>

const VIEW = { width: 960, height: 400 }
const BBOX = { minLon: 94, maxLon: 142, minLat: -12, maxLat: 7.5 }

let landPromise: Promise<Ring[] | null> | null = null

function loadLand(): Promise<Ring[] | null> {
  if (!landPromise) {
    landPromise = fetch("/landing/land-coast.json")
      .then((response) =>
        response.ok ? (response.json() as Promise<Ring[]>) : null
      )
      .catch(() => null)
  }
  return landPromise
}

function project(longitude: number, latitude: number) {
  return {
    x: ((longitude - BBOX.minLon) / (BBOX.maxLon - BBOX.minLon)) * VIEW.width,
    y: ((BBOX.maxLat - latitude) / (BBOX.maxLat - BBOX.minLat)) * VIEW.height,
  }
}

function inBounds([longitude, latitude]: [number, number]) {
  return (
    longitude >= BBOX.minLon - 0.5 &&
    longitude <= BBOX.maxLon + 0.5 &&
    latitude >= BBOX.minLat - 0.5 &&
    latitude <= BBOX.maxLat + 0.5
  )
}

function buildLandPath(rings: Ring[]) {
  return rings
    .filter((ring) => ring.some(inBounds))
    .map((ring) => {
      const [first, ...rest] = ring
      const start = project(first[0], first[1])
      const body = rest
        .map(([longitude, latitude]) => {
          const point = project(longitude, latitude)
          return `L${point.x.toFixed(1)} ${point.y.toFixed(1)}`
        })
        .join("")
      return `M${start.x.toFixed(1)} ${start.y.toFixed(1)}${body}Z`
    })
    .join("")
}

function markerSize(magnitude: number) {
  if (magnitude >= 5.5) return 8
  if (magnitude >= 4.5) return 6
  return 4
}

function formatMagnitude(magnitude: number) {
  return magnitude.toFixed(1).replace(".", ",")
}

const PROJECTED_QUAKES = DEMO_QUAKES.map((quake) => {
  const point = project(quake.longitude, quake.latitude)
  return {
    quake,
    left: (point.x / VIEW.width) * 100,
    top: (point.y / VIEW.height) * 100,
    size: markerSize(quake.magnitude),
    magnitudeLabel: formatMagnitude(quake.magnitude),
  }
})

const QUAKE_BY_ID = new Map(PROJECTED_QUAKES.map((entry) => [entry.quake.id, entry]))
const FOCUS_QUAKES = PROJECTED_QUAKES.filter((entry) => entry.quake.focus)
const GRID_LONS = [100, 110, 120, 130, 140].map((longitude) => ({
  longitude,
  x: project(longitude, 0).x,
}))
const GRID_LATS = [-10, -5, 0, 5].map((latitude) => ({
  latitude,
  y: project(0, latitude).y,
}))

function QuakeDetail({ quake }: { quake: DemoQuake }) {
  return (
    <div>
      <p className="font-mono text-[10px] text-[var(--brand)]">DATA SIMULASI</p>
      <p className="mt-1 text-xs font-medium leading-snug text-foreground">
        {quake.location}
      </p>
      <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
        Magnitudo {formatMagnitude(quake.magnitude)}
      </p>
      <p className="text-[11px] tabular-nums text-muted-foreground">
        Kedalaman {quake.depthKm} km
      </p>
      <p className="text-[11px] text-muted-foreground">
        Waktu simulasi {quake.scenarioTime}
      </p>
    </div>
  )
}

export default function CoreMap({ visible }: Props) {
  const [land, setLand] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [pinnedId, setPinnedId] = useState<string | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    loadLand().then((rings) => {
      if (active && rings) setLand(buildLandPath(rings))
    })
    return () => {
      active = false
    }
  }, [])

  const activeId = pinnedId ?? hoveredId
  const activeEntry = activeId ? (QUAKE_BY_ID.get(activeId) ?? null) : null
  const active = activeEntry?.quake ?? null

  useEffect(() => {
    if (!activeId) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPinnedId(null)
        setHoveredId(null)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [activeId])

  const activePosition = useMemo(() => {
    if (!activeEntry) return null
    return {
      left: activeEntry.left,
      top: activeEntry.top,
    }
  }, [activeEntry])

  return (
    <div className="flex h-full flex-col" data-product-viz="core">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono text-[var(--brand)]">DATA SIMULASI</span>
        <span>{DEMO_QUAKES.length} titik skenario</span>
      </div>

      <div
        ref={mapRef}
        onClick={() => setPinnedId(null)}
        className="relative mt-3 aspect-[12/5] w-full border border-white/10 bg-[#080808]"
      >
        {land ? (
          <svg
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
            className="h-full w-full"
            aria-hidden="true"
          >
            <g stroke="rgba(244,244,239,0.04)" strokeWidth="0.7">
              {GRID_LONS.map(({ longitude, x }) => (
                <line key={longitude} x1={x} x2={x} y1="0" y2={VIEW.height} />
              ))}
              {GRID_LATS.map(({ latitude, y }) => (
                <line key={latitude} x1="0" x2={VIEW.width} y1={y} y2={y} />
              ))}
            </g>
            <path
              d={land}
              fill="#141414"
              stroke="rgba(244,244,239,0.24)"
              strokeWidth="0.9"
              fillRule="evenodd"
            />
          </svg>
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <p className="text-[11px] text-muted-foreground">
              Memuat batas geografis...
            </p>
          </div>
        )}

        {PROJECTED_QUAKES.map(({ quake, left, top, size, magnitudeLabel }) => {
          const isActive = activeId === quake.id
          const dimmed = activeId !== null && !isActive
          return (
            <button
              key={quake.id}
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                setPinnedId(quake.id)
              }}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") setHoveredId(quake.id)
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "touch") setHoveredId(null)
              }}
              onFocus={() => setHoveredId(quake.id)}
              onBlur={() => setHoveredId(null)}
              aria-label={`${quake.location}, magnitudo ${magnitudeLabel}, kedalaman ${quake.depthKm} km, waktu simulasi ${quake.scenarioTime}`}
              aria-pressed={pinnedId === quake.id}
              className={`tr-quake-marker absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--brand)] ${
                dimmed ? "opacity-40" : "opacity-100"
              }`}
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              {quake.focus && visible ? (
                <span className="tr-quake-pulse" aria-hidden="true" />
              ) : null}
              <span
                aria-hidden="true"
                className={`block rounded-full bg-[var(--brand)] transition-[width,height,box-shadow,background-color] duration-200 ${
                  isActive
                    ? "ring-1 ring-[var(--brand)]/60 ring-offset-2 ring-offset-[#080808]"
                    : ""
                }`}
                style={{
                  width: isActive ? size * 1.4 : size,
                  height: isActive ? size * 1.4 : size,
                  opacity: isActive ? 1 : 0.85,
                }}
              />
            </button>
          )
        })}

        {active && activePosition ? (
          <div
            className="pointer-events-none absolute z-10 hidden w-[min(240px,calc(100%-16px))] border border-white/15 bg-[#0b0b0b]/97 px-3 py-2 shadow-[0_16px_40px_rgba(0,0,0,0.6)] sm:block"
            style={{
              left: `${Math.min(78, Math.max(22, activePosition.left))}%`,
              top: `${activePosition.top}%`,
              transform:
                activePosition.top < 40
                  ? "translate(-50%, 18px)"
                  : "translate(-50%, calc(-100% - 18px))",
            }}
          >
            <QuakeDetail quake={active} />
            {pinnedId ? (
              <button
                type="button"
                onClick={() => setPinnedId(null)}
                className="pointer-events-auto mt-1.5 text-[10px] text-muted-foreground hover:text-foreground"
                aria-label="Tutup detail gempa"
              >
                Tutup
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {active ? (
        <div className="mt-3 border border-white/12 bg-[#0d0d0d] p-3 sm:hidden">
          <QuakeDetail quake={active} />
          {pinnedId ? (
            <button
              type="button"
              onClick={() => setPinnedId(null)}
              className="mt-2 text-[10px] text-muted-foreground hover:text-foreground"
            >
              Tutup
            </button>
          ) : null}
        </div>
      ) : null}

      <ul className="mt-3 divide-y divide-white/10 border-y border-white/10 sm:hidden">
        {FOCUS_QUAKES.map(({ quake, magnitudeLabel }) => (
          <li key={quake.id}>
            <button
              type="button"
              onClick={() => setPinnedId(quake.id)}
              className="flex w-full items-baseline gap-2 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
            >
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--brand)]">
                M {magnitudeLabel}
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
                {quake.location}
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground/60">
                {quake.scenarioTime}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-1 rounded-full bg-[var(--brand)]" />
            <span className="inline-block size-1.5 rounded-full bg-[var(--brand)]" />
            <span className="inline-block size-2 rounded-full bg-[var(--brand)]" />
          </span>
          Ukuran titik mengikuti magnitudo simulasi
        </span>
        <span>Pulse pada tiga titik fokus skenario</span>
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground/70">
        Titik dan informasi gempa merupakan data simulasi untuk demonstrasi
        fitur pemetaan TraceOrbit Core. Data ini tidak menunjukkan kejadian
        gempa aktual.
      </p>
      <p className="sr-only">
        Peta menampilkan {DEMO_QUAKES.length} titik gempa simulasi di wilayah
        Indonesia.
      </p>
    </div>
  )
}
