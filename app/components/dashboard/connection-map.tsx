import { useMemo, useState } from "react"

export interface ConnectionNode {
  id: string
  label: string
  type?: string
  description?: string
}

export interface ConnectionEdge {
  from: string
  to: string
  label?: string
}

export interface ConnectionMapData {
  title?: string
  nodes: ConnectionNode[]
  edges: ConnectionEdge[]
}

const WIDTH = 640
const HEIGHT = 340
const CX = WIDTH / 2
const CY = HEIGHT / 2

export function ConnectionMap({ title, nodes, edges }: ConnectionMapData) {
  const [activeId, setActiveId] = useState<string | null>(null)

  const layout = useMemo(() => {
    const map = new Map<string, { x: number; y: number; node: ConnectionNode }>()
    if (nodes.length === 0) return map

    if (nodes.length === 1) {
      map.set(nodes[0].id, { x: CX, y: CY, node: nodes[0] })
      return map
    }

    // Center the first node, place the rest evenly around an elliptical ring
    map.set(nodes[0].id, { x: CX, y: CY, node: nodes[0] })
    const rest = nodes.slice(1)
    const rx = rest.length <= 6 ? 200 : 230
    const ry = rest.length <= 6 ? 115 : 128

    rest.forEach((node, index) => {
      const angle = (index / rest.length) * Math.PI * 2 - Math.PI / 2
      map.set(node.id, {
        x: CX + Math.cos(angle) * rx,
        y: CY + Math.sin(angle) * ry,
        node,
      })
    })

    return map
  }, [nodes])

  const activeNode = activeId ? layout.get(activeId)?.node ?? null : null

  return (
    <div className="mt-2 flex w-full flex-col overflow-hidden rounded-lg border border-border bg-card">
      {title ? (
        <div className="border-b border-border px-3 py-2 text-xs font-medium text-foreground">
          {title}
        </div>
      ) : null}

      <div className="w-full overflow-x-auto bg-background/40">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full min-w-[320px]"
          role="img"
          aria-label={title ?? "Peta koneksi"}
        >
          {edges.map((edge, index) => {
            const from = layout.get(edge.from)
            const to = layout.get(edge.to)
            if (!from || !to) return null
            const highlighted =
              activeId === edge.from || activeId === edge.to
            const mx = (from.x + to.x) / 2
            const my = (from.y + to.y) / 2

            return (
              <g key={`${edge.from}-${edge.to}-${index}`}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={
                    highlighted
                      ? "var(--primary)"
                      : "var(--muted-foreground)"
                  }
                  strokeOpacity={highlighted ? 0.95 : 0.35}
                  strokeWidth={highlighted ? 2 : 1.25}
                />
                {edge.label ? (
                  <text
                    x={mx}
                    y={my - 4}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[9px]"
                  >
                    {edge.label}
                  </text>
                ) : null}
              </g>
            )
          })}

          {nodes.map((node, index) => {
            const pos = layout.get(node.id)
            if (!pos) return null
            const isCenter = index === 0
            const isActive = activeId === node.id
            const boxW = Math.min(150, Math.max(88, node.label.length * 7 + 20))
            const boxH = isCenter ? 36 : 30

            return (
              <g
                key={node.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => setActiveId(isActive ? null : node.id)}
                className="cursor-pointer"
              >
                <rect
                  x={-boxW / 2}
                  y={-boxH / 2}
                  width={boxW}
                  height={boxH}
                  rx={8}
                  fill={isCenter ? "var(--primary)" : "var(--card)"}
                  stroke={
                    isActive || isCenter ? "var(--primary)" : "var(--border)"
                  }
                  strokeWidth={isActive ? 2 : 1}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={
                    isCenter
                      ? "var(--primary-foreground)"
                      : "var(--foreground)"
                  }
                  className="text-[11px] font-medium"
                >
                  {node.label.length > 20
                    ? `${node.label.slice(0, 19)}…`
                    : node.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {activeNode ? (
        <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{activeNode.label}</span>
          {activeNode.type ? ` · ${activeNode.type}` : ""}
          {activeNode.description ? ` — ${activeNode.description}` : ""}
        </div>
      ) : (
        <div className="border-t border-border px-3 py-1.5 text-[11px] text-muted-foreground">
          Klik node untuk menyorot koneksi · {nodes.length} node · {edges.length} koneksi
        </div>
      )}
    </div>
  )
}
