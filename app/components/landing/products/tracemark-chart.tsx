import { useEffect, useMemo, useRef, useState } from "react"

import {
  downsampleIndices,
  indexFromRatio,
  linePath,
} from "~/lib/product-chart-utils"
import { demoRangePoints } from "~/lib/product-demo"
import {
  formatDateWib,
  formatMarketValue,
  formatPercent,
  formatSigned,
} from "~/lib/product-format"
import {
  MARKET_INSTRUMENTS,
  MARKET_RANGES,
  type MarketInstrumentId,
  type MarketPoint,
  type MarketRangeId,
} from "~/lib/product-types"

const PAD = { top: 16, right: 16, bottom: 28, left: 54 }

export default function TracemarkChart() {
  const [instrument, setInstrument] = useState<MarketInstrumentId>("usd-idr")
  const [range, setRange] = useState<MarketRangeId>("6b")
  const [hover, setHover] = useState<number | null>(null)
  const [size, setSize] = useState({ w: 0, h: 280 })

  const wrapRef = useRef<HTMLDivElement>(null)
  const rectRef = useRef<DOMRect | null>(null)
  const frameRef = useRef(0)
  const pendingX = useRef(0)

  useEffect(() => {
    const element = wrapRef.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect()
      const w = Math.round(rect.width)
      const h = Math.round(rect.height)
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))
      rectRef.current = null
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    }
  }, [])

  const hasHover = hover !== null

  useEffect(() => {
    if (!hasHover) return
    const onOutside = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setHover(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHover(null)
    }
    document.addEventListener("pointerdown", onOutside)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onOutside)
      document.removeEventListener("keydown", onKey)
    }
  }, [hasHover])

  const points = useMemo(
    () => demoRangePoints(instrument, range),
    [instrument, range]
  )

  const currentInstrument = useMemo(
    () => MARKET_INSTRUMENTS.find((item) => item.id === instrument) ?? null,
    [instrument]
  )

  const geometry = useMemo(() => {
    if (points.length === 0 || size.w < 40 || size.h < 40) return null
    const count = points.length
    const plotW = Math.max(10, size.w - PAD.left - PAD.right)
    const plotH = Math.max(10, size.h - PAD.top - PAD.bottom)
    let rawMin = points[0].v
    let rawMax = points[0].v
    for (let i = 1; i < count; i++) {
      const v = points[i].v
      if (v < rawMin) rawMin = v
      if (v > rawMax) rawMax = v
    }
    const span = rawMax - rawMin || Math.max(1, Math.abs(rawMax) * 0.002)
    const min = rawMin - span * 0.08
    const max = rawMax + span * 0.08
    const xAt = (index: number) =>
      PAD.left + (count === 1 ? plotW / 2 : (index / (count - 1)) * plotW)
    const yAt = (value: number) =>
      PAD.top + (1 - (value - min) / (max - min)) * plotH
    const plotted = points.map((point, index) => ({
      x: xAt(index),
      y: yAt(point.v),
    }))
    const indices = downsampleIndices(count, size.w < 560 ? 200 : 500)
    const labelIndices = [
      ...new Set([
        0,
        Math.round((count - 1) / 3),
        Math.round(((count - 1) * 2) / 3),
        count - 1,
      ]),
    ]
    return {
      count,
      plotW,
      plotH,
      path: linePath(plotted, indices),
      plotted,
      ticks: [0, 1 / 3, 2 / 3, 1].map((ratio) => ({
        y: PAD.top + plotH * ratio,
        value: max - (max - min) * ratio,
      })),
      labels: labelIndices.map((index) => ({
        index,
        x: xAt(index),
        t: points[index].t,
      })),
    }
  }, [points, size])

  const shownIndex = hover ?? points.length - 1
  const point: MarketPoint | null = points[shownIndex] ?? null
  const previousPoint: MarketPoint | null =
    shownIndex > 0 ? (points[shownIndex - 1] ?? null) : null
  const shownChange =
    point && previousPoint && previousPoint.v !== 0
      ? {
          abs: point.v - previousPoint.v,
          pct: ((point.v - previousPoint.v) / previousPoint.v) * 100,
        }
      : null

  const scheduleHover = (clientX: number) => {
    pendingX.current = clientX
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      const rect = rectRef.current
      if (!rect || !geometry) return
      const ratio = (pendingX.current - rect.left - PAD.left) / geometry.plotW
      setHover(indexFromRatio(ratio, geometry.count))
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!geometry) return
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault()
      const step = event.key === "ArrowRight" ? 1 : -1
      setHover((current) => {
        const base = current ?? geometry.count - 1
        return Math.min(geometry.count - 1, Math.max(0, base + step))
      })
    } else if (event.key === "Escape") {
      setHover(null)
    }
  }

  const tooltip = useMemo(() => {
    if (!geometry || hover === null || !point) return null
    const plotted = geometry.plotted[hover]
    if (!plotted) return null
    const width = 158
    const height = 74
    return {
      left: Math.min(
        Math.max(plotted.x - width / 2, 6),
        Math.max(6, size.w - width - 6)
      ),
      top: plotted.y < height + 18 ? plotted.y + 12 : plotted.y - height - 12,
      width,
      point: plotted,
    }
  }, [geometry, hover, point, size.w])

  const latest = points.at(-1) ?? null
  const summary = latest
    ? `${currentInstrument?.label ?? ""} ${formatMarketValue(latest.v)}, data simulasi per ${formatDateWib(latest.t)}.`
    : "Grafik kurs simulasi harian."

  return (
    <div className="flex h-full flex-col" data-product-viz="tracemark">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {MARKET_INSTRUMENTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setInstrument(item.id)
              setHover(null)
            }}
            aria-pressed={instrument === item.id}
            className={`min-h-8 px-2.5 font-mono text-[11px] tracking-wide transition-colors ${
              instrument === item.id
                ? "bg-white/[0.06] text-foreground"
                : "text-muted-foreground hover:text-foreground/80"
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-[10px] text-muted-foreground/60">
          DEMO DATA
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            {currentInstrument?.name}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">
              {point ? formatMarketValue(point.v) : "—"}
            </p>
            {shownChange ? (
              <p className="text-xs tabular-nums text-muted-foreground">
                {formatSigned(shownChange.abs, 0)} (
                {formatPercent(shownChange.pct)})
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Perubahan harian</p>
            )}
          </div>
        </div>
        <div
          className="flex items-center gap-1"
          role="group"
          aria-label="Rentang waktu"
        >
          {MARKET_RANGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setRange(item.id)
                setHover(null)
              }}
              aria-pressed={range === item.id}
              className={`min-h-8 min-w-8 px-1.5 font-mono text-[11px] transition-colors ${
                range === item.id
                  ? "text-foreground underline decoration-[var(--brand)] decoration-2 underline-offset-4"
                  : "text-muted-foreground hover:text-foreground/80"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={wrapRef}
        role="group"
        tabIndex={0}
        aria-label={`Grafik ${summary} Gunakan panah kiri dan kanan untuk menjelajah titik data.`}
        className="relative mt-4 min-h-[220px] flex-1 cursor-crosshair touch-pan-y select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)] sm:min-h-[260px]"
        onKeyDown={handleKeyDown}
        onPointerEnter={(event) => {
          rectRef.current = event.currentTarget.getBoundingClientRect()
          if (event.pointerType !== "touch") scheduleHover(event.clientX)
        }}
        onPointerMove={(event) => {
          if (!rectRef.current) {
            rectRef.current = event.currentTarget.getBoundingClientRect()
          }
          scheduleHover(event.clientX)
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            setHover(null)
            rectRef.current = null
          }
        }}
        onPointerDown={(event) => {
          rectRef.current = event.currentTarget.getBoundingClientRect()
          scheduleHover(event.clientX)
        }}
      >
        {geometry && point ? (
          <>
            <svg
              width={size.w}
              height={size.h}
              viewBox={`0 0 ${size.w} ${size.h}`}
              className="block"
              aria-hidden="true"
            >
              {geometry.ticks.map((tick) => (
                <g key={tick.y}>
                  <line
                    x1={PAD.left}
                    x2={size.w - PAD.right}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="rgba(244,244,239,0.08)"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD.left - 9}
                    y={tick.y + 3.5}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="rgba(244,244,239,0.42)"
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatMarketValue(tick.value)}
                  </text>
                </g>
              ))}
              {geometry.labels.map((label, index) => (
                <text
                  key={`${label.index}-${index}`}
                  x={label.x}
                  y={size.h - 7}
                  textAnchor={
                    index === 0
                      ? "start"
                      : index === geometry.labels.length - 1
                        ? "end"
                        : "middle"
                  }
                  fontSize="9.5"
                  fill="rgba(244,244,239,0.42)"
                >
                  {formatDateWib(label.t, {
                    day: "2-digit",
                    month: "short",
                    year: undefined,
                  })}
                </text>
              ))}
              <path
                key={`${instrument}-${range}`}
                d={geometry.path}
                pathLength={1}
                className="tr-line-draw"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {hover !== null && geometry.plotted[hover] ? (
                <g>
                  <line
                    x1={geometry.plotted[hover].x}
                    x2={geometry.plotted[hover].x}
                    y1={PAD.top - 4}
                    y2={size.h - PAD.bottom}
                    stroke="rgba(244,244,239,0.34)"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                  <circle
                    cx={geometry.plotted[hover].x}
                    cy={geometry.plotted[hover].y}
                    r="4"
                    fill="var(--brand)"
                    stroke="#050505"
                    strokeWidth="2"
                  />
                </g>
              ) : null}
            </svg>
            {tooltip && point ? (
              <div
                className="pointer-events-none absolute z-10 border border-white/12 bg-[#0b0b0b]/95 px-2.5 py-2 text-[11px] shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
                style={{
                  left: tooltip.left,
                  top: tooltip.top,
                  width: tooltip.width,
                }}
              >
                <p className="text-sm font-medium tabular-nums text-foreground">
                  {formatMarketValue(point.v)}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {formatDateWib(point.t)}
                </p>
                {shownChange ? (
                  <p className="mt-0.5 tabular-nums text-muted-foreground">
                    {formatSigned(shownChange.abs, 0)} (
                    {formatPercent(shownChange.pct)}) vs titik sebelumnya
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
        <span className="font-mono text-[var(--brand)]">DATA SIMULASI</span>
        {latest ? <span>Data demo per {formatDateWib(latest.t)}</span> : null}
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground/70">
        Data yang ditampilkan merupakan simulasi untuk keperluan demonstrasi
        produk dan tidak mencerminkan kondisi pasar aktual.
      </p>
      <p className="sr-only">{summary}</p>
    </div>
  )
}
