import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

import { Container, Section } from "~/components/landing/container"
import { SourceIllustration } from "~/components/landing/sources/source-illustrations"
import { CONNECTED_SOURCES } from "~/lib/connected-sources"

type Point = { x: number; y: number }
type Link = { start: Point; end: Point }
type Geometry = {
  width: number
  height: number
  links: Link[]
  output: Link | null
}

type TraceGeometry = {
  x: number
  y: number
  d: string
  pinX: number
  pinY: number
  outX: number
  outY: number
}

const INFO_GAP = 24
const OUT_X = 198.5
const OUT_Y = 100

function traceGeometry(index: number, count: number): TraceGeometry {
  const a = count > 1 ? (index / (count - 1) - 0.5) * 1.51 : 0
  const x = 100 - 98.5 * Math.cos(a)
  const y = 100 + 98.5 * Math.sin(a)
  const sign = y < 100 ? -1 : 1
  const py = 100 + sign * (24 + (9 * Math.abs(y - 100)) / 68)
  const d = [
    "M",
    x,
    y,
    "C",
    x + 21,
    y,
    39,
    py + sign * 15,
    57,
    py + sign * 7,
    "S",
    76,
    py - sign * 8,
    94,
    py,
    "C",
    116,
    py + sign * 11,
    123,
    py + sign * 23,
    143,
    py + sign * 16,
    "S",
    160,
    100,
    OUT_X,
    OUT_Y,
  ].join(" ")
  return { x, y, d, pinX: 94, pinY: py, outX: OUT_X, outY: OUT_Y }
}

const TERRAIN_PATH = `M-8 64 C19 61 11 22 37 22 S76 48 95 21 S103 1 111 -8
      M1 76 C22 69 17 29 37 28 S77 56 100 24 S111 3 119 -6
      M-2 84 C26 74 20 37 38 35 S79 66 105 27 S125 7 128 -5
      M-5 96 C38 73 21 39 43 43 S86 70 109 31 S138 14 140 -5
      M-5 107 C41 76 29 44 46 51 S88 75 113 35 S148 18 151 -5
      M-5 117 C45 87 32 51 50 60 S94 79 118 40 S156 26 164 -4
      M-5 126 C47 99 38 65 54 69 S99 85 123 45 S169 29 176 -4
      M-5 132 C35 118 45 78 62 78 S103 94 128 50 S183 31 189 -4
      M-5 139 C29 132 52 78 77 87 S116 87 134 55 S183 45 211 2
      M89 -5 C87 14 84 28 67 24 S44 8 29 17 S21 28 -3 42
      M83 -6 C79 27 65 16 57 12 S33 7 26 12
      M75 -5 Q73 12 57 6
      M215 26 C185 58 161 33 140 60 S150 79 173 71 S196 62 209 68
      M209 39 C181 58 165 44 149 61 S164 67 174 64 S198 55 207 60
      M208 50 C185 57 168 52 159 59 C152 66 184 54 208 55
      M-5 147 C37 140 49 84 74 95 S110 76 126 83 C154 95 175 58 210 78
      M-5 155 C43 145 46 94 76 104 S114 84 130 91 C150 99 175 69 210 92
      M-5 163 C42 154 50 101 78 113 S111 96 136 99 S173 81 210 103
      M-5 174 C46 160 48 110 78 122 S115 105 139 107 S170 93 210 113
      M-5 182 C47 166 47 116 80 131 S115 114 140 115 S170 103 210 125
      M-5 191 C51 176 46 123 81 139 S116 124 141 123 S171 111 210 139
      M-5 200 C55 184 45 128 82 147 S117 134 143 131 S173 119 210 155
      M13 204 C57 187 49 135 83 155 S121 144 144 139 S172 131 210 168
      M27 208 C56 192 55 144 85 164 S122 156 146 147 S176 145 208 179
      M43 210 C63 191 61 154 87 173 S123 166 147 156 S169 155 202 189
      M56 210 C68 188 71 168 89 182 S125 180 147 166 S164 164 195 202
      M69 210 C76 190 81 185 94 194 S128 190 146 177 S159 175 185 211
      M110 211 C140 208 151 167 173 211`

function curvePath(start: Point, end: Point) {
  const dx = end.x - start.x
  const c1 = start.x + dx * 0.52
  const c2 = end.x - dx * 0.24
  return `M${start.x} ${start.y} C${c1} ${start.y} ${c2} ${end.y} ${end.x} ${end.y}`
}

export function ConnectedSources() {
  const [selectedId, setSelectedId] = useState(CONNECTED_SOURCES[0].id)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [entered, setEntered] = useState(false)
  const [visible, setVisible] = useState(false)
  const [docVisible, setDocVisible] = useState(true)
  const [geometry, setGeometry] = useState<Geometry | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const diagramRef = useRef<HTMLDivElement>(null)
  const faceRef = useRef<SVGSVGElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([])

  const count = CONNECTED_SOURCES.length
  const activeId = hoveredId ?? selectedId
  const activeIndex = Math.max(
    0,
    CONNECTED_SOURCES.findIndex((source) => source.id === activeId)
  )
  const activeSource = CONNECTED_SOURCES[activeIndex] ?? CONNECTED_SOURCES[0]
  const activeTrace = traceGeometry(activeIndex, count)

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const prefix = `ta-${uid}`

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        if (entry.isIntersecting) setEntered(true)
        setVisible(entry.isIntersecting)
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
    )
    observer.observe(root)
    const onVisibility = () => setDocVisible(!document.hidden)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  useEffect(() => {
    const diagram = diagramRef.current
    const face = faceRef.current
    if (!diagram || !face) return

    let frame = 0
    const measure = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const rect = diagram.getBoundingClientRect()
        const faceRect = face.getBoundingClientRect()
        if (rect.width < 1 || faceRect.width < 1) return

        const toDiagram = (localX: number, localY: number) => ({
          x: faceRect.left - rect.left + (localX / 200) * faceRect.width,
          y: faceRect.top - rect.top + (localY / 200) * faceRect.height,
        })

        const links: Link[] = []
        CONNECTED_SOURCES.forEach((_, index) => {
          const row = rowRefs.current[index]
          if (!row) return
          const port = traceGeometry(index, CONNECTED_SOURCES.length)
          const rowRect = row.getBoundingClientRect()
          links.push({
            start: {
              x: rowRect.right - rect.left,
              y: rowRect.top - rect.top + rowRect.height / 2,
            },
            end: toDiagram(port.x, port.y),
          })
        })

        let output: Link | null = null
        const info = infoRef.current
        if (info) {
          const infoRect = info.getBoundingClientRect()
          const infoLeft = infoRect.left - rect.left
          if (infoLeft > faceRect.right - rect.left + INFO_GAP) {
            const exit = toDiagram(OUT_X, OUT_Y)
            output = {
              start: exit,
              end: { x: infoLeft - 8, y: exit.y },
            }
          }
        }

        setGeometry({
          width: rect.width,
          height: rect.height,
          links,
          output,
        })
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(diagram)
    observer.observe(face)
    rowRefs.current.forEach((row) => {
      if (row) observer.observe(row)
    })
    if (infoRef.current) observer.observe(infoRef.current)
    window.addEventListener("resize", measure)
    document.fonts?.ready.then(measure).catch(() => {})

    return () => {
      if (frame) cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  const moveFocus = (index: number, delta: number) => {
    const next = (index + delta + CONNECTED_SOURCES.length) % CONNECTED_SOURCES.length
    rowRefs.current[next]?.focus()
  }

  return (
    <Section id="sumber-sinyal">
      <Container>
        <div
          ref={rootRef}
          data-entered={entered ? "true" : "false"}
          data-paused={!visible || !docVisible ? "true" : "false"}
          className="tr-src-root flex flex-col gap-10 sm:gap-12"
        >
          <div className="tr-src-intro flex max-w-3xl flex-col gap-3 sm:gap-4">
            <p className="tr-src-eyebrow flex items-center gap-3 text-base text-muted-foreground">
              Sumber terhubung
            </p>
            <h2 className="tr-src-heading text-3xl leading-[1.15] font-medium tracking-tight text-balance sm:text-4xl">
              Data nyata yang dibaca Trace AI.
            </h2>
            <p className="tr-src-desc max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
              Seluruh analisis, overlay peta, dan rantai dampak dibangun dari
              feed publik yang benar-benar terhubung di aplikasi ini.
            </p>
          </div>

          <div
            ref={diagramRef}
            className="tr-src-diagram relative grid grid-cols-[minmax(0,58fr)_minmax(0,42fr)] border-y border-white/12 md:grid-cols-[minmax(0,56fr)_minmax(0,44fr)] lg:grid-cols-[minmax(0,30fr)_minmax(0,33fr)_minmax(0,37fr)]"
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") setHoveredId(null)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setHoveredId(null)
            }}
          >
            <div
              role="group"
              aria-label="Daftar sumber data terhubung"
              className="tr-src-list relative z-10"
            >
              {CONNECTED_SOURCES.map((source, index) => {
                const isSelected = source.id === selectedId
                const isActive = source.id === activeId
                const Icon = source.icon
                return (
                  <button
                    key={source.id}
                    ref={(element) => {
                      rowRefs.current[index] = element
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    aria-controls="connected-source-info"
                    onClick={() => {
                      setSelectedId(source.id)
                      setHoveredId(null)
                    }}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "touch") setHoveredId(source.id)
                    }}
                    onFocus={() => setHoveredId(source.id)}
                    onBlur={() => setHoveredId(null)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault()
                        moveFocus(index, 1)
                      } else if (event.key === "ArrowUp") {
                        event.preventDefault()
                        moveFocus(index, -1)
                      }
                    }}
                    style={{ "--tr-src-index": index } as CSSProperties}
                    className={`tr-src-row flex w-full items-center gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--brand)] sm:gap-4 ${
                      isActive ? "is-active" : ""
                    }`}
                  >
                    <span className="tr-src-icon shrink-0" aria-hidden="true">
                      <Icon className="size-[18px] md:size-5 lg:size-[21px]" />
                    </span>
                    <span className="tr-src-name min-w-0 flex-1 text-[13px] font-medium leading-snug text-pretty text-muted-foreground md:text-sm lg:text-[15px]">
                      {source.source}
                    </span>
                    <span className="tr-src-dot shrink-0" aria-hidden="true" />
                  </button>
                )
              })}
            </div>

            <div className="tr-src-flow relative z-10 overflow-hidden">
              <div className="tr-src-grid-dots" aria-hidden="true" />
              <div className="tr-src-node-wrap absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="tr-src-node relative flex items-center justify-center rounded-full">
                  <svg
                    ref={faceRef}
                    className="tr-src-face pointer-events-none absolute inset-0 aspect-square h-full w-full"
                    viewBox="0 0 200 200"
                    fill="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={`${prefix}-rim`} x1=".14" y1="0" x2=".81" y2="1">
                        <stop stopColor="#d1d3d4" />
                        <stop offset=".14" stopColor="#737679" />
                        <stop offset=".33" stopColor="#393c3f" />
                        <stop offset=".63" stopColor="#202325" />
                        <stop offset=".88" stopColor="#777b7e" />
                        <stop offset="1" stopColor="#37383b" />
                      </linearGradient>
                      <linearGradient id={`${prefix}-metal`} x1=".14" y1=".08" x2=".68" y2="1">
                        <stop stopColor="#525557" />
                        <stop offset=".1" stopColor="#282b2d" />
                        <stop offset=".49" stopColor="#181a1b" />
                        <stop offset=".94" stopColor="#111213" />
                        <stop offset="1" stopColor="#282a2b" />
                      </linearGradient>
                      <radialGradient id={`${prefix}-rock`} cx=".31" cy=".03" r=".95">
                        <stop stopColor="#27292b" />
                        <stop offset=".72" stopColor="#131516" />
                        <stop offset="1" stopColor="#101113" />
                      </radialGradient>
                      <linearGradient id={`${prefix}-lines`} x1="0" y1="0" x2=".15" y2="1">
                        <stop stopColor="#82888b" />
                        <stop offset=".3" stopColor="#676c70" />
                        <stop offset=".51" stopColor="#404447" />
                        <stop offset=".76" stopColor="#515659" />
                        <stop offset="1" stopColor="#767a80" />
                      </linearGradient>
                      <radialGradient id={`${prefix}-clear`}>
                        <stop offset=".4" stopColor="black" />
                        <stop offset=".64" stopColor="#141414" />
                        <stop offset=".95" stopColor="white" />
                      </radialGradient>
                      <mask id={`${prefix}-field`}>
                        <rect width="200" height="200" fill="white" />
                        <ellipse
                          cx="100"
                          cy="100"
                          rx="102"
                          ry="40"
                          fill={`url(#${prefix}-clear)`}
                        />
                      </mask>
                      <clipPath id={`${prefix}-cut`}>
                        <circle cx="100" cy="100" r="93.5" />
                      </clipPath>
                      <path id={`${prefix}-terrain`} d={TERRAIN_PATH} />
                    </defs>
                    <circle
                      cx="100"
                      cy="100"
                      r="99.3"
                      fill={`url(#${prefix}-metal)`}
                      stroke={`url(#${prefix}-rim)`}
                      strokeWidth="1.4"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="94.5"
                      fill={`url(#${prefix}-rock)`}
                      stroke="#08090a"
                      strokeWidth="2.6"
                    />
                    <g
                      clipPath={`url(#${prefix}-cut)`}
                      mask={`url(#${prefix}-field)`}
                    >
                      <use
                        href={`#${prefix}-terrain`}
                        stroke="#060709"
                        strokeWidth="1.6"
                        opacity=".83"
                      />
                      <use
                        href={`#${prefix}-terrain`}
                        transform="translate(0 .95)"
                        stroke={`url(#${prefix}-lines)`}
                        strokeWidth="1.04"
                        opacity=".93"
                      />
                    </g>
                    <circle
                      cx="100"
                      cy="100"
                      r="93.8"
                      stroke={`url(#${prefix}-rim)`}
                      opacity=".59"
                      strokeWidth=".8"
                    />
                    <g className="tr-src-route">
                      <path
                        d={activeTrace.d}
                        stroke="#0C1217"
                        strokeOpacity="0.8"
                        strokeWidth="4.4"
                        fill="none"
                        strokeLinecap="round"
                      />
                      <path
                        d={activeTrace.d}
                        stroke="var(--brand)"
                        strokeWidth="1.5"
                        fill="none"
                        vectorEffect="non-scaling-stroke"
                        strokeLinecap="round"
                      />
                      <path
                        key={`${activeId}-route`}
                        className="tr-src-flash"
                        d={activeTrace.d}
                        pathLength={100}
                        stroke="#E7F6FF"
                        strokeWidth="1.6"
                        fill="none"
                        vectorEffect="non-scaling-stroke"
                        strokeDasharray="18 82"
                        strokeLinecap="round"
                      />
                      <circle
                        cx={activeTrace.pinX}
                        cy={activeTrace.pinY}
                        r="3.35"
                        fill="#E7F6FF"
                        stroke="#141A1E"
                        strokeWidth="1.7"
                      />
                    </g>
                    <g className="tr-src-ports">
                      {CONNECTED_SOURCES.map((source, index) => {
                        const port = traceGeometry(index, count)
                        const isSelectedPort = index === activeIndex
                        return (
                          <circle
                            key={source.id}
                            cx={port.x}
                            cy={port.y}
                            r="2.5"
                            fill={isSelectedPort ? "#F0F9FF" : "#111315"}
                            stroke={isSelectedPort ? "var(--brand)" : "#727679"}
                            strokeWidth="1.25"
                          />
                        )
                      })}
                      <circle
                        cx={OUT_X}
                        cy={OUT_Y}
                        r="2.5"
                        fill="#F0F9FF"
                        stroke="var(--brand)"
                        strokeWidth="1.25"
                      />
                    </g>
                  </svg>
                  <span className="relative text-[12px] font-semibold tracking-[-0.04em] text-[#F5F5F2] lg:text-[13px]">
                    Trace AI
                  </span>
                </div>
              </div>
            </div>

            <div
              id="connected-source-info"
              ref={infoRef}
              className="tr-src-info relative z-10 col-span-2 grid border-t border-white/12 lg:col-span-1 lg:items-center lg:border-t-0 lg:border-l lg:border-white/10"
            >
              {CONNECTED_SOURCES.map((source) => {
                const isActive = source.id === activeId
                return (
                  <article
                    key={source.id}
                    aria-hidden={!isActive}
                    className={`tr-src-panel col-start-1 row-start-1 px-1 pt-6 pb-6 sm:px-6 lg:px-0 lg:pl-8 ${
                      isActive ? "is-active" : ""
                    }`}
                  >
                    <div className="tr-src-ill-box h-[104px] w-full sm:h-[112px] lg:h-[120px]">
                      <SourceIllustration name={source.illustration} />
                    </div>
                    <h3 className="mt-5 text-xl leading-tight font-medium tracking-tight text-foreground sm:text-[22px] lg:text-2xl">
                      {source.category}
                    </h3>
                    <p className="mt-2.5 max-w-md text-[15px] leading-[1.7] text-muted-foreground">
                      {source.summary}
                    </p>
                  </article>
                )
              })}
            </div>

            {geometry ? (
              <svg
                className="tr-src-connections pointer-events-none absolute inset-0 z-0 h-full w-full"
                viewBox={`0 0 ${geometry.width} ${geometry.height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {geometry.links.map((link, index) => {
                  const source = CONNECTED_SOURCES[index]
                  if (!source) return null
                  const isActive = source.id === activeId
                  const path = curvePath(link.start, link.end)
                  return (
                    <g key={source.id}>
                      <path
                        className={`tr-src-line${isActive ? " is-active" : ""}`}
                        d={path}
                        pathLength={1}
                        fill="none"
                      />
                      {isActive ? (
                        <path
                          key={`${activeId}-in`}
                          className="tr-src-flash tr-src-flash-in"
                          d={path}
                          pathLength={100}
                          stroke="#E7F6FF"
                          strokeWidth={1.7}
                          fill="none"
                          strokeDasharray="14 86"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      ) : null}
                    </g>
                  )
                })}
                {geometry.output ? (
                  <>
                    <path
                      className="tr-src-line tr-src-output is-active"
                      d={curvePath(geometry.output.start, geometry.output.end)}
                      pathLength={1}
                      fill="none"
                    />
                    <path
                      key={`${activeId}-out`}
                      className="tr-src-flash tr-src-flash-out"
                      d={curvePath(geometry.output.start, geometry.output.end)}
                      pathLength={100}
                      stroke="#E7F6FF"
                      strokeWidth={1.7}
                      fill="none"
                      strokeDasharray="14 86"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </>
                ) : null}
              </svg>
            ) : null}
          </div>

          <p className="sr-only" aria-live="polite">
            Sumber aktif: {activeSource.source}. {activeSource.summary}
          </p>
        </div>
      </Container>
    </Section>
  )
}
