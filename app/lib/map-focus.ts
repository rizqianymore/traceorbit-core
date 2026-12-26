export type AgentMapFocus = {
  center: [number, number]
  zoom: number
  label: string
}

function isCoord(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    Math.abs(value[0]) <= 180 &&
    Math.abs(value[1]) <= 90
  )
}

export function sanitizeMapFocus(value: unknown): AgentMapFocus | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  const center = record.center
  if (!isCoord(center)) return null
  const rawZoom =
    typeof record.zoom === "number" && Number.isFinite(record.zoom)
      ? record.zoom
      : 6.5
  const zoom = Math.min(Math.max(rawZoom, 3), 12)
  const label =
    typeof record.label === "string" && record.label.trim()
      ? record.label.trim().slice(0, 80)
      : "Lokasi kejadian"
  return {
    center: [center[0], center[1]],
    zoom,
    label,
  }
}
