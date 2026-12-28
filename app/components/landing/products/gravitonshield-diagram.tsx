import { useState } from "react"

type ShieldNode = {
  id: string
  title: string
  technical: string
  description: string
  x: number
  y: number
  width: number
  anchor: [number, number]
}

const NODES: ShieldNode[] = [
  {
    id: "isolasi",
    title: "Isolasi proses",
    technical: "Process isolation",
    description:
      "Pekerjaan analis berjalan di proses terpisah, sehingga data investigasi tidak bercampur dengan sesi kerja biasa.",
    x: 62,
    y: 40,
    width: 158,
    anchor: [200, 86],
  },
  {
    id: "anti-spyware",
    title: "Anti-spyware",
    technical: "Anti-spyware",
    description:
      "Proteksi anti-spyware menjaga perangkat analis dari perangkat lunak yang mencoba membaca data sensitif.",
    x: 400,
    y: 40,
    width: 158,
    anchor: [420, 86],
  },
  {
    id: "akses",
    title: "Kontrol akses",
    technical: "Access control",
    description:
      "Pembatasan akses proses memastikan hanya komponen yang berwenang yang dapat menyentuh data analis.",
    x: 34,
    y: 148,
    width: 148,
    anchor: [182, 168],
  },
  {
    id: "enkripsi",
    title: "Enkripsi disk",
    technical: "Disk encryption",
    description:
      "Enkripsi disk penuh melindungi data saat perangkat analis dibawa berpindah lokasi.",
    x: 438,
    y: 148,
    width: 148,
    anchor: [438, 168],
  },
  {
    id: "ruang-kerja",
    title: "Ruang kerja terisolasi",
    technical: "Protected workspace",
    description:
      "Ruang kerja terisolasi menjadi batas antara data sensitif dan lingkungan kerja sehari-hari.",
    x: 228,
    y: 252,
    width: 164,
    anchor: [310, 252],
  },
]

const CORE = { x: 222, y: 136, width: 176, height: 64 }

const LINKS: Record<string, string> = {
  isolasi: "M252 148 L200 148 L200 86",
  "anti-spyware": "M368 148 L420 148 L420 86",
  akses: "M222 168 L182 168",
  enkripsi: "M398 168 L438 168",
  "ruang-kerja": "M310 200 L310 252",
}

export default function GravitonShieldDiagram() {
  const [hovered, setHovered] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const activeId = pinned ?? hovered
  const active = NODES.find((node) => node.id === activeId) ?? null

  const select = (id: string) => {
    setPinned((current) => (current === id ? null : id))
  }

  return (
    <div className="flex h-full flex-col" data-product-viz="gravitonshield">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono text-[var(--brand)]">Konsep arsitektur</span>
        <span>Bukan telemetri status operasional</span>
      </div>

      <div
        className="mt-3 flex flex-1 items-center"
        onPointerLeave={() => setHovered(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setPinned(null)
            setHovered(null)
          }
        }}
      >
        <svg
          viewBox="0 0 620 320"
          className="h-auto max-h-[330px] w-full"
          role="group"
          aria-label="Diagram kapabilitas GravitonShield OS"
        >
          <g
            stroke="rgba(244,244,239,0.16)"
            strokeWidth="1"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="0.5"
              y="0.5"
              width="619"
              height="319"
              stroke="rgba(244,244,239,0.06)"
            />
            <line
              x1="0"
              y1="171"
              x2="620"
              y2="171"
              stroke="rgba(244,244,239,0.04)"
              strokeDasharray="2 6"
            />
            <line
              x1="310"
              y1="0"
              x2="310"
              y2="320"
              stroke="rgba(244,244,239,0.04)"
              strokeDasharray="2 6"
            />
          </g>

          {NODES.map((node) => (
            <path
              key={node.id}
              d={LINKS[node.id]}
              fill="none"
              stroke={
                activeId === node.id ? "var(--brand)" : "rgba(244,244,239,0.22)"
              }
              strokeWidth={activeId === node.id ? 1.4 : 1}
              className={activeId === node.id ? "tr-shield-flow" : undefined}
            />
          ))}

          <g>
            <rect
              x={CORE.x}
              y={CORE.y}
              width={CORE.width}
              height={CORE.height}
              fill="#101010"
              stroke="rgba(244,244,239,0.28)"
            />
            <text
              x={CORE.x + CORE.width / 2}
              y={CORE.y + 27}
              textAnchor="middle"
              fontSize="12.5"
              fill="#f4f4ef"
              fontWeight="600"
            >
              GravitonShield OS
            </text>
            <text
              x={CORE.x + CORE.width / 2}
              y={CORE.y + 45}
              textAnchor="middle"
              fontSize="9.5"
              fill="rgba(244,244,239,0.48)"
            >
              lapisan isolasi perangkat analis
            </text>
          </g>

          {NODES.map((node) => {
            const isActive = activeId === node.id
            const dimmed = activeId !== null && !isActive
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-pressed={pinned === node.id}
                aria-label={`${node.title}. ${node.description}`}
                onClick={() => select(node.id)}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setHovered(node.id)
                }}
                onFocus={() => setHovered(node.id)}
                onBlur={() => setHovered(null)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    select(node.id)
                  }
                }}
                className="cursor-pointer outline-none"
                opacity={dimmed ? 0.5 : 1}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.width}
                  height="46"
                  fill={isActive ? "#121212" : "#0b0b0b"}
                  stroke={isActive ? "var(--brand)" : "rgba(244,244,239,0.2)"}
                  strokeWidth={isActive ? 1.4 : 1}
                />
                <circle
                  cx={node.anchor[0]}
                  cy={node.anchor[1]}
                  r={isActive ? 3.2 : 2.4}
                  fill={isActive ? "var(--brand)" : "rgba(244,244,239,0.34)"}
                />
                <text
                  x={node.x + 12}
                  y={node.y + 20}
                  fontSize="11"
                  fill={isActive ? "#f4f4ef" : "rgba(244,244,239,0.78)"}
                >
                  {node.title}
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + 34}
                  fontSize="9"
                  fill={
                    isActive
                      ? "rgba(124,196,255,0.86)"
                      : "rgba(244,244,239,0.4)"
                  }
                >
                  {node.technical}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="mt-3 min-h-[76px] border-t border-white/10 pt-3">
        {active ? (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              {active.title}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {active.description}
            </p>
            <p className="text-[10px] text-muted-foreground/60">
              {pinned === active.id
                ? "Detail dikunci. Pilih node lain atau tekan Escape."
                : "Klik node untuk mengunci detail."}
            </p>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Arahkan kursor atau fokus keyboard ke node untuk melihat fungsi tiap
            lapisan. Diagram menggambarkan konsep, bukan status aktif.
          </p>
        )}
      </div>
    </div>
  )
}
