import type { LiveCategory, LiveSeverity } from "~/lib/live-types"

export type CategoryFilter = LiveCategory | "semua"

export type ChatMessage = {
  id: number
  role: "agent" | "human"
  text: string
}

export const categoryFilterOrder: CategoryFilter[] = [
  "semua",
  "gempa",
  "cuaca",
  "penerbangan",
  "pasar",
  "berita",
  "siber",
]

export const severityDot: Record<LiveSeverity, string> = {
  critical: "bg-red-400",
  high: "bg-amber-400",
  medium: "bg-sky-400",
  low: "bg-emerald-400",
}
