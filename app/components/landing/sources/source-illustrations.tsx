const ACCENT = "var(--brand)"
const MUTED = "rgba(244,244,239,0.30)"
const FAINT = "rgba(244,244,239,0.14)"
const TEXT = "rgba(244,244,239,0.62)"
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace"

const frame = {
  viewBox: "0 0 320 120",
  preserveAspectRatio: "xMinYMid meet",
  className: "tr-src-ill h-full w-full",
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
  "aria-hidden": true,
} as const

const stroke = {
  vectorEffect: "non-scaling-stroke",
} as const

function Seismic() {
  return (
    <svg {...frame}>
      <line x1="12" x2="308" y1="60" y2="60" stroke={FAINT} {...stroke} />
      <path
        d="M12 60h22l7-6 6 16 7-26 7 34 7-18 6 8h18l7-4 6 10 7-20 6 24 7-12h22l6 4 7-14 6 18 7-8h20l6 2 7-6h28"
        stroke={MUTED}
        strokeWidth="1"
        {...stroke}
      />
      <path
        className="tr-ill-draw"
        pathLength={1}
        d="M196 60l7-6 6 14 7-22 6 26 7-12 6 4h16"
        stroke={ACCENT}
        strokeWidth="1.4"
        {...stroke}
      />
      <circle cx="242" cy="60" r="3" fill={ACCENT} className="tr-ill-dot" />
      <circle
        cx="242"
        cy="60"
        r="12"
        stroke={ACCENT}
        strokeWidth="0.8"
        opacity="0.4"
        className="tr-ill-ring"
      />
      <circle
        cx="242"
        cy="60"
        r="22"
        stroke={ACCENT}
        strokeWidth="0.6"
        opacity="0.18"
        className="tr-ill-ring tr-ill-ring-late"
      />
      <text x="12" y="104" fill={TEXT} fontSize="9" fontFamily={MONO}>
        gelombang seismik
      </text>
    </svg>
  )
}

function Weather() {
  return (
    <svg {...frame}>
      <path
        className="tr-ill-draw"
        pathLength={1}
        d="M14 82c34-20 52 12 86-2s48-26 82-8 46 14 76 2"
        stroke={MUTED}
        strokeWidth="1"
        {...stroke}
      />
      <path
        className="tr-ill-draw tr-ill-delay-1"
        pathLength={1}
        d="M14 64c30-16 48 10 80-2s52-22 84-6 44 12 76 0"
        stroke={MUTED}
        strokeWidth="1"
        {...stroke}
      />
      <path
        className="tr-ill-draw tr-ill-delay-1"
        pathLength={1}
        d="M14 46c26-14 46 8 76-2s54-18 86-4 42 10 76-2"
        stroke={ACCENT}
        strokeWidth="1.4"
        {...stroke}
      />
      <circle cx="262" cy="34" r="9" stroke={ACCENT} strokeWidth="1" {...stroke} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
        const rad = (angle * Math.PI) / 180
        return (
          <line
            key={angle}
            x1={262 + Math.cos(rad) * 12}
            y1={34 + Math.sin(rad) * 12}
            x2={262 + Math.cos(rad) * 16}
            y2={34 + Math.sin(rad) * 16}
            stroke={FAINT}
            strokeWidth="1"
            {...stroke}
          />
        )
      })}
      <text x="14" y="104" fill={TEXT} fontSize="9" fontFamily={MONO}>
        kontur atmosfer
      </text>
    </svg>
  )
}

const FLIGHT_PATH = "M 22 86 C 94 24, 186 44, 296 32"

function Flight() {
  return (
    <svg {...frame}>
      <path d={FLIGHT_PATH} stroke={FAINT} strokeWidth="1" {...stroke} />
      <path
        d="M 22 96 C 96 58, 172 76, 296 58"
        stroke={FAINT}
        strokeWidth="1"
        {...stroke}
      />
      <path
        className="tr-ill-draw"
        pathLength={1}
        d={FLIGHT_PATH}
        stroke={ACCENT}
        strokeWidth="1.4"
        {...stroke}
      />
      <circle cx="22" cy="86" r="2.6" stroke={MUTED} strokeWidth="1" {...stroke} />
      <circle cx="296" cy="32" r="2.6" stroke={ACCENT} strokeWidth="1" {...stroke} />
      <g
        className="tr-ill-plane"
        style={{
          offsetPath: `path('${FLIGHT_PATH}')`,
          offsetRotate: "auto",
        }}
      >
        <path
          d="M8 0 4 11 0 0 4-11Z"
          fill="#08090a"
          stroke={ACCENT}
          strokeWidth="1"
          {...stroke}
        />
      </g>
      <circle cx="94" cy="52" r="2" fill={MUTED} className="tr-ill-dot" />
      <circle cx="196" cy="50" r="2" fill={MUTED} className="tr-ill-dot tr-ill-delay-1" />
      <text x="14" y="112" fill={TEXT} fontSize="9" fontFamily={MONO}>
        jalur ads-b
      </text>
    </svg>
  )
}

const CANDLES: Array<{ x: number; open: number; close: number; high: number; low: number }> = [
  { x: 20, open: 78, close: 64, high: 56, low: 84 },
  { x: 34, open: 64, close: 70, high: 58, low: 78 },
  { x: 48, open: 70, close: 58, high: 50, low: 76 },
  { x: 62, open: 58, close: 62, high: 52, low: 68 },
  { x: 76, open: 62, close: 48, high: 42, low: 66 },
  { x: 90, open: 48, close: 54, high: 44, low: 60 },
  { x: 104, open: 54, close: 44, high: 38, low: 58 },
  { x: 118, open: 44, close: 50, high: 40, low: 56 },
  { x: 132, open: 50, close: 36, high: 30, low: 54 },
  { x: 146, open: 36, close: 42, high: 32, low: 48 },
  { x: 160, open: 42, close: 32, high: 26, low: 46 },
  { x: 174, open: 32, close: 38, high: 28, low: 44 },
  { x: 188, open: 38, close: 30, high: 24, low: 42 },
  { x: 202, open: 30, close: 24, high: 18, low: 36 },
  { x: 216, open: 24, close: 30, high: 20, low: 36 },
  { x: 230, open: 30, close: 22, high: 16, low: 34 },
  { x: 244, open: 22, close: 28, high: 18, low: 34 },
  { x: 258, open: 28, close: 20, high: 14, low: 32 },
  { x: 272, open: 20, close: 26, high: 16, low: 32 },
  { x: 286, open: 26, close: 18, high: 12, low: 30 },
]

function Market() {
  return (
    <svg {...frame}>
      <line x1="12" x2="308" y1="106" y2="106" stroke={FAINT} {...stroke} />
      {CANDLES.map((candle, index) => {
        const up = candle.close < candle.open
        const color = up ? ACCENT : MUTED
        const top = Math.min(candle.open, candle.close)
        const height = Math.max(2, Math.abs(candle.close - candle.open))
        return (
          <g
            key={candle.x}
            className="tr-ill-candle"
            style={{ animationDelay: `${index * 34}ms` }}
          >
            <line
              x1={candle.x + 3}
              x2={candle.x + 3}
              y1={candle.high}
              y2={candle.low}
              stroke={color}
              strokeWidth="0.8"
              {...stroke}
            />
            <rect
              x={candle.x}
              y={top}
              width="7"
              height={height}
              fill={color}
              opacity={up ? 0.9 : 0.7}
            />
          </g>
        )
      })}
      <text x="14" y="118" fill={TEXT} fontSize="9" fontFamily={MONO}>
        ilustrasi pergerakan
      </text>
    </svg>
  )
}

const CURRENCIES = ["USD", "EUR", "SGD", "JPY"]

function Currency() {
  return (
    <svg {...frame}>
      {CURRENCIES.map((code, index) => {
        const y = 24 + index * 24
        return (
          <g key={code} className="tr-ill-fade" style={{ animationDelay: `${index * 70}ms` }}>
            <text x="14" y={y} fill={TEXT} fontSize="11" fontFamily={MONO}>
              {code}
            </text>
            <circle cx="52" cy={y - 3} r="2" stroke={MUTED} strokeWidth="1" {...stroke} />
            <path
              className="tr-ill-draw tr-ill-delay-1"
              pathLength={1}
              d={`M54 ${y - 3} C 120 ${y - 3}, 172 57, 236 57`}
              stroke={index === 0 ? ACCENT : MUTED}
              strokeWidth={index === 0 ? 1.3 : 1}
              {...stroke}
            />
          </g>
        )
      })}
      <circle cx="238" cy="57" r="2.6" stroke={ACCENT} strokeWidth="1" {...stroke} />
      <text
        className="tr-ill-output-label"
        x="250"
        y="61"
        fill={TEXT}
        fontSize="12"
        fontWeight="600"
        fontFamily={MONO}
      >
        IDR
      </text>
      <path
        className="tr-ill-flow-segment"
        pathLength={1000}
        d="M54 21 C 120 21, 172 57, 236 57"
        stroke={ACCENT}
        strokeWidth="2"
        strokeDasharray="60 940"
        {...stroke}
      />
      <text x="14" y="112" fill={TEXT} fontSize="9" fontFamily={MONO}>
        konversi kurs
      </text>
    </svg>
  )
}

function Shield() {
  return (
    <svg {...frame}>
      <path
        d="M160 18L198 32V60c0 21-19 36-38 42-19-6-38-21-38-42V32Z"
        stroke={MUTED}
        strokeWidth="1.1"
        {...stroke}
      />
      <path
        className="tr-ill-shield-pulse"
        d="M160 18L198 32V60c0 21-19 36-38 42-19-6-38-21-38-42V32Z"
        stroke={ACCENT}
        strokeWidth="0.8"
        opacity="0.28"
        {...stroke}
      />
      {[
        { y: 40, x1: 12, x2: 116 },
        { y: 62, x1: 26, x2: 122 },
        { y: 84, x1: 44, x2: 128 },
        { y: 52, x1: 308, x2: 200 },
        { y: 78, x1: 292, x2: 196 },
      ].map((line, index) => (
        <g key={`${line.y}-${index}`}>
          <path
            className="tr-ill-draw tr-ill-delay-1"
            pathLength={1}
            d={`M${line.x1} ${line.y} L${line.x2} ${line.y}`}
            stroke={index === 1 ? ACCENT : FAINT}
            strokeWidth={index === 1 ? 1.3 : 1}
            {...stroke}
          />
          <circle
            cx={line.x1}
            cy={line.y}
            r="2"
            fill={index === 1 ? ACCENT : MUTED}
            className="tr-ill-dot"
            style={{ animationDelay: `${index * 60}ms` }}
          />
        </g>
      ))}
      <path
        className="tr-ill-flow-segment"
        pathLength={1000}
        d="M26 62 L122 62"
        stroke={ACCENT}
        strokeWidth="2"
        strokeDasharray="26 974"
        {...stroke}
      />
      <text x="14" y="112" fill={TEXT} fontSize="9" fontFamily={MONO}>
        katalog kev
      </text>
    </svg>
  )
}

const BARS = [26, 34, 30, 44, 40, 52, 46, 60, 66]

function Economy() {
  return (
    <svg {...frame}>
      <line x1="16" x2="304" y1="102" y2="102" stroke={FAINT} {...stroke} />
      {BARS.map((height, index) => (
        <rect
          key={index}
          className="tr-ill-bar"
          x={20 + index * 32}
          y={102 - height}
          width="16"
          height={height}
          fill={index > 5 ? ACCENT : MUTED}
          opacity={index > 5 ? 0.85 : 0.5}
          style={{ animationDelay: `${index * 55}ms` }}
        />
      ))}
      <path
        className="tr-ill-draw tr-ill-delay-1"
        pathLength={1}
        d="M28 76l32-4 32 14 32-12 32-8 32 6 32-14"
        stroke={ACCENT}
        strokeWidth="1.2"
        {...stroke}
      />
      <text x="16" y="118" fill={TEXT} fontSize="9" fontFamily={MONO}>
        indikator tahunan
      </text>
    </svg>
  )
}

const NEWS_NODES: Array<[number, number]> = [
  [58, 26],
  [92, 88],
  [210, 22],
  [256, 66],
  [202, 100],
  [118, 14],
]

function News() {
  return (
    <svg {...frame}>
      <circle cx="160" cy="60" r="5" fill={MUTED} />
      {NEWS_NODES.map(([x, y], index) => (
        <g key={`${x}-${y}`}>
          <path
            className="tr-ill-draw tr-ill-delay-1"
            pathLength={1}
            d={`M160 60 C 148 ${(60 + y) / 2}, ${(160 + x) / 2} ${y}, ${x} ${y}`}
            stroke={index < 2 ? ACCENT : FAINT}
            strokeWidth={index < 2 ? 1.2 : 1}
            {...stroke}
          />
          <circle
            cx={x}
            cy={y}
            r={index < 2 ? 3 : 2.4}
            className="tr-ill-dot"
            fill={index < 2 ? ACCENT : MUTED}
            style={{ animationDelay: `${260 + index * 80}ms` }}
          />
        </g>
      ))}
      <text x="16" y="112" fill={TEXT} fontSize="9" fontFamily={MONO}>
        rantai informasi
      </text>
    </svg>
  )
}

const ILLUSTRATIONS = {
  seismic: Seismic,
  weather: Weather,
  flight: Flight,
  market: Market,
  currency: Currency,
  shield: Shield,
  economy: Economy,
  news: News,
}

export function SourceIllustration({
  name,
}: {
  name: keyof typeof ILLUSTRATIONS
}) {
  const Illustration = ILLUSTRATIONS[name]
  return <Illustration />
}
