import { randomUUID } from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"

import type { SupabaseClient } from "@supabase/supabase-js"

import {
  isExpiredAt,
  maybeCleanupExpired,
  pruneExpiredEntries,
} from "~/lib/retention.server"

export type AuditKind = "human" | "agent" | "system"

export type AuditEntry = {
  id: string
  at: string
  actor: string
  kind: AuditKind
  action: string
  detail: string
}

export type StoreContext = {
  supabase: SupabaseClient | null
  userId: string | null
}

export const localStore: StoreContext = { supabase: null, userId: null }

const AUDIT_PATH = path.resolve(process.cwd(), "data/audit-log.jsonl")
const MAX_ENTRIES = 500
const MAX_LOCAL_BYTES = 512 * 1024
const LOCAL_PRUNE_INTERVAL_MS = 10 * 60_000
let lastLocalPruneAt = 0

async function pruneAuditLocal() {
  try {
    const raw = await fs.readFile(AUDIT_PATH, "utf8")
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
    const tempPath = `${AUDIT_PATH}.tmp`
    await fs.writeFile(
      tempPath,
      kept.length > 0 ? `${kept.join("\n")}\n` : "",
      "utf8"
    )
    await fs.rename(tempPath, AUDIT_PATH)
  } catch {}
}

type AuditRow = {
  id: string
  created_at: string
  actor: string
  kind: AuditKind
  action: string
  detail: string
}

function truncate(value: string, max: number) {
  return value.slice(0, max)
}

function toEntry(row: AuditRow): AuditEntry {
  return {
    id: row.id,
    at: row.created_at,
    actor: row.actor ?? "Sistem",
    kind: row.kind ?? "system",
    action: row.action,
    detail: row.detail ?? "",
  }
}

async function compactAuditLocal() {
  try {
    const stat = await fs.stat(AUDIT_PATH)
    if (stat.size <= MAX_LOCAL_BYTES) return
    const raw = await fs.readFile(AUDIT_PATH, "utf8")
    const lines = raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
    if (lines.length <= MAX_ENTRIES) return
    const tempPath = `${AUDIT_PATH}.tmp`
    await fs.writeFile(
      tempPath,
      `${lines.slice(-MAX_ENTRIES).join("\n")}\n`,
      "utf8"
    )
    await fs.rename(tempPath, AUDIT_PATH)
  } catch {}
}

async function appendAuditLocal(
  input: Omit<AuditEntry, "id" | "at">
): Promise<AuditEntry> {
  const entry: AuditEntry = {
    id: randomUUID(),
    at: new Date().toISOString(),
    actor: truncate(input.actor, 80),
    kind: input.kind,
    action: truncate(input.action, 160),
    detail: truncate(input.detail, 1200),
  }
  await fs.mkdir(path.dirname(AUDIT_PATH), { recursive: true })
  await fs.appendFile(AUDIT_PATH, `${JSON.stringify(entry)}\n`, "utf8")
  await compactAuditLocal()
  if (Date.now() - lastLocalPruneAt >= LOCAL_PRUNE_INTERVAL_MS) {
    lastLocalPruneAt = Date.now()
    await pruneAuditLocal()
  }
  return entry
}

async function readAuditLocal(limit: number): Promise<AuditEntry[]> {
  try {
    const raw = await fs.readFile(AUDIT_PATH, "utf8")
    const entries: AuditEntry[] = []
    for (const line of raw.split("\n")) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const parsed = JSON.parse(trimmed) as Partial<AuditEntry>
        if (
          typeof parsed.id === "string" &&
          typeof parsed.at === "string" &&
          typeof parsed.action === "string"
        ) {
          entries.push({
            id: parsed.id,
            at: parsed.at,
            actor: parsed.actor ?? "Sistem",
            kind: parsed.kind ?? "system",
            action: parsed.action,
            detail: parsed.detail ?? "",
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

export async function appendAudit(
  input: Omit<AuditEntry, "id" | "at">,
  context: StoreContext = localStore
): Promise<AuditEntry> {
  const payload = {
    actor: truncate(input.actor, 80),
    kind: input.kind,
    action: truncate(input.action, 160),
    detail: truncate(input.detail, 1200),
  }

  maybeCleanupExpired(context)

  if (context.supabase) {
    const { data, error } = await context.supabase.rpc("append_audit_log", {
      p_kind: payload.kind,
      p_action: payload.action,
      p_detail: payload.detail,
    })
    const row = Array.isArray(data) ? data[0] : data
    if (!error && row) return toEntry(row as AuditRow)
    console.error("[audit] gagal menulis ke Supabase:", error?.message)
  }

  return appendAuditLocal(payload)
}

export async function readAudit(
  limit = 100,
  context: StoreContext = localStore
): Promise<AuditEntry[]> {
  const safeLimit = Math.min(Math.max(limit, 1), MAX_ENTRIES)

  maybeCleanupExpired(context)

  if (context.supabase) {
    const { data, error } = await context.supabase
      .from("audit_logs")
      .select("id, created_at, actor, kind, action, detail")
      .order("created_at", { ascending: false })
      .limit(safeLimit)

    if (!error && data) return (data as AuditRow[]).map(toEntry)
    console.error("[audit] gagal membaca dari Supabase:", error?.message)
  }

  return readAuditLocal(safeLimit)
}
