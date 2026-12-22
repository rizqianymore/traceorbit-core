import { randomUUID } from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"

export type FeedbackVerdict = "up" | "down"

export type FeedbackEntry = {
  id: string
  at: string
  actor: string
  verdict: FeedbackVerdict
  question: string
  reply: string
  correction: string
}

export type FeedbackStats = {
  total: number
  up: number
  down: number
  accuracyPercent: number | null
  withCorrection: number
  lastAt: string | null
}

const FEEDBACK_PATH = path.resolve(process.cwd(), "data/feedback-log.jsonl")
const MAX_ENTRIES = 500

export async function appendFeedback(
  input: Omit<FeedbackEntry, "id" | "at">
): Promise<FeedbackEntry> {
  const entry: FeedbackEntry = {
    id: randomUUID(),
    at: new Date().toISOString(),
    actor: input.actor.slice(0, 80),
    verdict: input.verdict,
    question: input.question.slice(0, 1000),
    reply: input.reply.slice(0, 4000),
    correction: input.correction.slice(0, 1000),
  }
  await fs.mkdir(path.dirname(FEEDBACK_PATH), { recursive: true })
  await fs.appendFile(FEEDBACK_PATH, `${JSON.stringify(entry)}\n`, "utf8")
  return entry
}

export function summarizeFeedback(entries: FeedbackEntry[]): FeedbackStats {
  const up = entries.filter((entry) => entry.verdict === "up").length
  const down = entries.filter((entry) => entry.verdict === "down").length
  const total = entries.length
  return {
    total,
    up,
    down,
    accuracyPercent: total > 0 ? Math.round((up / total) * 100) : null,
    withCorrection: entries.filter((entry) => entry.correction.trim()).length,
    lastAt: entries[0]?.at ?? null,
  }
}

export async function readFeedback(limit = 100): Promise<FeedbackEntry[]> {
  try {
    const raw = await fs.readFile(FEEDBACK_PATH, "utf8")
    const entries: FeedbackEntry[] = []
    for (const line of raw.split("\n")) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const parsed = JSON.parse(trimmed) as Partial<FeedbackEntry>
        if (
          typeof parsed.id === "string" &&
          typeof parsed.at === "string" &&
          (parsed.verdict === "up" || parsed.verdict === "down")
        ) {
          entries.push({
            id: parsed.id,
            at: parsed.at,
            actor: parsed.actor ?? "Analis",
            verdict: parsed.verdict,
            question: parsed.question ?? "",
            reply: parsed.reply ?? "",
            correction: parsed.correction ?? "",
          })
        }
      } catch {
        // Lewati baris yang rusak
      }
    }
    return entries.slice(-Math.min(limit, MAX_ENTRIES)).reverse()
  } catch {
    return []
  }
}
