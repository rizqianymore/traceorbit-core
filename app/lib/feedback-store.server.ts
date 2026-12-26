import { randomUUID } from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"

import type { StoreContext } from "~/lib/audit-store.server"
import { localStore } from "~/lib/audit-store.server"
import {
  isExpiredAt,
  maybeCleanupExpired,
  pruneExpiredEntries,
} from "~/lib/retention.server"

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
const MAX_LOCAL_BYTES = 512 * 1024
const LOCAL_PRUNE_INTERVAL_MS = 10 * 60_000
let lastLocalPruneAt = 0

async function pruneFeedbackLocal() {
  try {
    const raw = await fs.readFile(FEEDBACK_PATH, "utf8")
    const lines = raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
    const now = Date.now()
    const kept: string[] = []
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line) as { at?: unknown }
        if (typeof parsed.at === "string" && isExpiredAt(parsed.at, now)) {
          continue
        }
      } catch {}
      kept.push(line)
    }
    if (kept.length === lines.length) return
    const tempPath = `${FEEDBACK_PATH}.tmp`
    await fs.writeFile(
      tempPath,
      kept.length > 0 ? `${kept.join("\n")}\n` : "",
      "utf8"
    )
    await fs.rename(tempPath, FEEDBACK_PATH)
  } catch {}
}

type FeedbackRow = {
  id: string
  created_at: string
  actor: string
  verdict: FeedbackVerdict
  question: string
  reply: string
  correction: string
}

function truncate(value: string, max: number) {
  return value.slice(0, max)
}

function toEntry(row: FeedbackRow): FeedbackEntry {
  return {
    id: row.id,
    at: row.created_at,
    actor: row.actor ?? "Analis",
    verdict: row.verdict,
    question: row.question ?? "",
    reply: row.reply ?? "",
    correction: row.correction ?? "",
  }
}

async function compactFeedbackLocal() {
  try {
    const stat = await fs.stat(FEEDBACK_PATH)
    if (stat.size <= MAX_LOCAL_BYTES) return
    const raw = await fs.readFile(FEEDBACK_PATH, "utf8")
    const lines = raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
    if (lines.length <= MAX_ENTRIES) return
    const tempPath = `${FEEDBACK_PATH}.tmp`
    await fs.writeFile(
      tempPath,
      `${lines.slice(-MAX_ENTRIES).join("\n")}\n`,
      "utf8"
    )
    await fs.rename(tempPath, FEEDBACK_PATH)
  } catch {}
}

async function appendFeedbackLocal(
  input: Omit<FeedbackEntry, "id" | "at">
): Promise<FeedbackEntry> {
  const entry: FeedbackEntry = {
    id: randomUUID(),
    at: new Date().toISOString(),
    actor: truncate(input.actor, 80),
    verdict: input.verdict,
    question: truncate(input.question, 1000),
    reply: truncate(input.reply, 4000),
    correction: truncate(input.correction, 1000),
  }
  await fs.mkdir(path.dirname(FEEDBACK_PATH), { recursive: true })
  await fs.appendFile(FEEDBACK_PATH, `${JSON.stringify(entry)}\n`, "utf8")
  await compactFeedbackLocal()
  if (Date.now() - lastLocalPruneAt >= LOCAL_PRUNE_INTERVAL_MS) {
    lastLocalPruneAt = Date.now()
    await pruneFeedbackLocal()
  }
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

async function readFeedbackLocal(limit: number): Promise<FeedbackEntry[]> {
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
      } catch {}
    }
    return pruneExpiredEntries(entries)
      .slice(-Math.min(limit, MAX_ENTRIES))
      .reverse()
  } catch {
    return []
  }
}

export async function appendFeedback(
  input: Omit<FeedbackEntry, "id" | "at">,
  context: StoreContext = localStore
): Promise<FeedbackEntry> {
  const payload = {
    actor: truncate(input.actor, 80),
    verdict: input.verdict,
    question: truncate(input.question, 1000),
    reply: truncate(input.reply, 4000),
    correction: truncate(input.correction, 1000),
  }

  maybeCleanupExpired(context)

  if (context.supabase) {
    const { data, error } = await context.supabase.rpc(
      "append_agent_feedback",
      {
        p_verdict: payload.verdict,
        p_question: payload.question,
        p_reply: payload.reply,
        p_correction: payload.correction,
      }
    )
    const row = Array.isArray(data) ? data[0] : data
    if (!error && row) return toEntry(row as FeedbackRow)
    console.error("[feedback] gagal menulis ke Supabase:", error?.message)
  }

  return appendFeedbackLocal(payload)
}

export async function readFeedback(
  limit = 100,
  context: StoreContext = localStore
): Promise<FeedbackEntry[]> {
  const safeLimit = Math.min(Math.max(limit, 1), MAX_ENTRIES)

  maybeCleanupExpired(context)

  if (context.supabase) {
    const { data, error } = await context.supabase
      .from("agent_feedback")
      .select("id, created_at, actor, verdict, question, reply, correction")
      .order("created_at", { ascending: false })
      .limit(safeLimit)

    if (!error && data) return (data as FeedbackRow[]).map(toEntry)
    console.error("[feedback] gagal membaca dari Supabase:", error?.message)
  }

  return readFeedbackLocal(safeLimit)
}
