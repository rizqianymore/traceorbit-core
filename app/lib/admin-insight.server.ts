import type { SupabaseClient } from "@supabase/supabase-js"

import { readFeedback } from "~/lib/feedback-store.server"
import { localStore, readAudit } from "~/lib/audit-store.server"
import { log } from "~/lib/logger.server"
import { isMemberRole, type MemberRole } from "~/lib/roles.server"
import type { ResolvedUser } from "~/lib/supabase.server"

export type InsightMember = {
  id: string
  email: string
  fullName: string | null
  role: MemberRole
  createdAt: string
  audit24h: number
  lastAuditAt: string | null
}

export type InsightAuditEntry = {
  id: string
  at: string
  actor: string
  kind: string
  action: string
}

export type InsightFeedbackEntry = {
  id: string
  at: string
  verdict: string
  question: string
  correction: string
  actor: string
}

export type AdminInsight = {
  generatedAt: string
  auditWindowHours: number
  snapshotWindowHours: number
  retentionHours: number
  counts: Record<string, number>
  roles: Record<string, number>
  audit: {
    total24h: number
    byKind: Record<string, number>
    hourly: { at: number; count: number }[]
    topActors: { actor: string; count: number }[]
    latest: InsightAuditEntry[]
  }
  feedback: {
    total24h: number
    up: number
    down: number
    withCorrection: number
    latest: InsightFeedbackEntry[]
  }
  history: { total24h: number; users24h: number; lastAt: string | null }
  snapshots: {
    total48h: number
    latestLiveAt: string | null
    latestEconomyAt: string | null
    latestGeneratedAt: string | null
  }
  members: InsightMember[]
  source: "supabase" | "lokal"
}

type AdminInsightResult = {
  insight: AdminInsight
  schemaReady: boolean
}

const HOUR_MS = 60 * 60_000
const AUDIT_WINDOW_MS = 24 * HOUR_MS
const SNAPSHOT_WINDOW_MS = 48 * HOUR_MS

function isMissingFunction(message: string) {
  return /PGRST202|function.*not found|does not exist|42P01/i.test(message)
}

function asRecord(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object") return {}
  const result: Record<string, number> = {}
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const num = Number(raw)
    if (Number.isFinite(num)) result[key] = num
  }
  return result
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function asNumber(value: unknown): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null
}

/** Normalisasi JSON dari RPC; bentuk tak terduga tidak boleh membuat halaman crash. */
function normalizeInsight(raw: unknown): AdminInsight {
  const source =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  const audit = (source.audit ?? {}) as Record<string, unknown>
  const feedback = (source.feedback ?? {}) as Record<string, unknown>
  const history = (source.history ?? {}) as Record<string, unknown>
  const snapshots = (source.snapshots ?? {}) as Record<string, unknown>

  return {
    generatedAt: asString(source.generatedAt) ?? new Date().toISOString(),
    auditWindowHours: asNumber(source.auditWindowHours) || 24,
    snapshotWindowHours: asNumber(source.snapshotWindowHours) || 48,
    retentionHours: asNumber(source.retentionHours) || 24,
    counts: asRecord(source.counts),
    roles: asRecord(source.roles),
    audit: {
      total24h: asNumber(audit.total24h),
      byKind: asRecord(audit.byKind),
      hourly: asArray<AdminInsight["audit"]["hourly"][number]>(
        audit.hourly
      ).map((point) => ({
        at: asNumber(point.at),
        count: asNumber(point.count),
      })),
      topActors: asArray<AdminInsight["audit"]["topActors"][number]>(
        audit.topActors
      ),
      latest: asArray<InsightAuditEntry>(audit.latest),
    },
    feedback: {
      total24h: asNumber(feedback.total24h),
      up: asNumber(feedback.up),
      down: asNumber(feedback.down),
      withCorrection: asNumber(feedback.withCorrection),
      latest: asArray<InsightFeedbackEntry>(feedback.latest),
    },
    history: {
      total24h: asNumber(history.total24h),
      users24h: asNumber(history.users24h),
      lastAt: asString(history.lastAt),
    },
    snapshots: {
      total48h: asNumber(snapshots.total48h),
      latestLiveAt: asString(snapshots.latestLiveAt),
      latestEconomyAt: asString(snapshots.latestEconomyAt),
      latestGeneratedAt: asString(snapshots.latestGeneratedAt),
    },
    members: asArray<InsightMember>(source.members).map((member) => ({
      ...member,
      role: isMemberRole(member.role) ? member.role : "analyst",
      audit24h: asNumber(member.audit24h),
      lastAuditAt: asString(member.lastAuditAt),
    })),
    source: "supabase",
  }
}

/** Susunan jam terakhir, dipakai saat data hanya tersedia lokal. */
function hourlyBuckets(
  entries: { at: string }[]
): AdminInsight["audit"]["hourly"] {
  const now = Date.now()
  const start = new Date(now - 23 * HOUR_MS)
  start.setMinutes(0, 0, 0)
  const buckets: AdminInsight["audit"]["hourly"] = []
  for (let i = 0; i < 24; i += 1) {
    const at = new Date(start.getTime() + i * HOUR_MS)
    buckets.push({ at: at.getTime(), count: 0 })
  }
  for (const entry of entries) {
    const time = new Date(entry.at).getTime()
    if (!Number.isFinite(time) || time < start.getTime()) continue
    const index = Math.floor((time - start.getTime()) / HOUR_MS)
    if (index >= 0 && index < buckets.length) buckets[index].count += 1
  }
  return buckets
}

/** Fallback tanpa Supabase: agregasi file JSONL lokal dengan aturan retensi yang sama. */
async function buildLocalInsight(
  resolved: ResolvedUser
): Promise<AdminInsightResult> {
  const now = Date.now()
  const [auditEntries, feedbackEntries] = await Promise.all([
    readAudit(500, localStore).catch(() => []),
    readFeedback(500, localStore).catch(() => []),
  ])

  const recentAudit = auditEntries.filter((entry) => {
    const time = new Date(entry.at).getTime()
    return Number.isFinite(time) && now - time <= AUDIT_WINDOW_MS
  })
  const recentFeedback = feedbackEntries.filter((entry) => {
    const time = new Date(entry.at).getTime()
    return Number.isFinite(time) && now - time <= AUDIT_WINDOW_MS
  })

  const byKind: Record<string, number> = {}
  const byActor = new Map<string, number>()
  for (const entry of recentAudit) {
    byKind[entry.kind] = (byKind[entry.kind] ?? 0) + 1
    byActor.set(entry.actor, (byActor.get(entry.actor) ?? 0) + 1)
  }
  const topActors = [...byActor.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([actor, count]) => ({ actor, count }))

  const up = recentFeedback.filter((entry) => entry.verdict === "up").length
  const down = recentFeedback.filter((entry) => entry.verdict === "down").length
  const user = resolved.user
  const members: InsightMember[] = user
    ? [
        {
          id: user.id,
          email: user.email ?? "",
          fullName:
            (user.user_metadata?.full_name as string | undefined) ?? null,
          role: "admin",
          createdAt: user.created_at ?? new Date().toISOString(),
          audit24h: recentAudit.filter((entry) => entry.kind === "human")
            .length,
          lastAuditAt: recentAudit.at(-1)?.at ?? null,
        },
      ]
    : []

  return {
    schemaReady: false,
    insight: {
      generatedAt: new Date(now).toISOString(),
      auditWindowHours: 24,
      snapshotWindowHours: 48,
      retentionHours: 24,
      counts: {
        profiles: members.length,
        auditLogs: auditEntries.length,
        feedback: feedbackEntries.length,
        snapshots: 0,
      },
      roles: { admin: members.length },
      audit: {
        total24h: recentAudit.length,
        byKind,
        hourly: hourlyBuckets(recentAudit),
        topActors,
        latest: recentAudit
          .slice(-8)
          .reverse()
          .map((entry) => ({
            id: entry.id,
            at: entry.at,
            actor: entry.actor,
            kind: entry.kind,
            action: entry.action,
          })),
      },
      feedback: {
        total24h: recentFeedback.length,
        up,
        down,
        withCorrection: recentFeedback.filter((entry) =>
          entry.correction.trim()
        ).length,
        latest: recentFeedback
          .slice(-5)
          .reverse()
          .map((entry) => ({
            id: entry.id,
            at: entry.at,
            verdict: entry.verdict,
            question: entry.question.slice(0, 160),
            correction: entry.correction.slice(0, 240),
            actor: entry.actor,
          })),
      },
      history: { total24h: 0, users24h: 0, lastAt: null },
      snapshots: {
        total48h: 0,
        latestLiveAt: null,
        latestEconomyAt: null,
        latestGeneratedAt: null,
      },
      members,
      source: "lokal",
    },
  }
}

let warnedMissingInsight = false

export async function loadAdminInsight(
  resolved: ResolvedUser
): Promise<AdminInsightResult> {
  if (!resolved.supabase) {
    return buildLocalInsight(resolved)
  }

  const client = resolved.supabase as SupabaseClient
  const { data, error } = await client.rpc("admin_insight")

  if (error) {
    if (isMissingFunction(error.message)) {
      if (!warnedMissingInsight) {
        warnedMissingInsight = true
        log("warn", "admin_insight_missing", { message: error.message })
      }
      return buildLocalInsight(resolved)
    }
    log("error", "admin_insight_failed", { message: error.message })
    return buildLocalInsight(resolved)
  }

  return { insight: normalizeInsight(data), schemaReady: true }
}
