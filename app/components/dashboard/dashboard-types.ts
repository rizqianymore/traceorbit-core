import type { ConnectionMapData } from "~/components/dashboard/connection-map"
import type { AgentEvidence } from "~/lib/evidence-types"
import type { LiveCategory, LiveSeverity } from "~/lib/live-types"

export type CategoryFilter = LiveCategory | "semua"

export type RecommendationDecision = "pending" | "approved" | "rejected"

export type AgentRecommendation = {
  text: string
  decision: RecommendationDecision
}

export type ChatFeedback = {
  verdict: "up" | "down"
  correction?: string
  state: "sending" | "saved" | "error"
}

export type AgentToolTrace = {
  tool: string
  args: Record<string, unknown>
  status: "ok" | "error"
  summary: string
  durationMs: number
}

export type ChatMessage = {
  id: number
  role: "agent" | "human"
  text: string
  question?: string
  evidence?: AgentEvidence | null
  feedback?: ChatFeedback
  recommendations?: AgentRecommendation[]
  connectionMap?: ConnectionMapData | null
  toolTrace?: AgentToolTrace[]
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
