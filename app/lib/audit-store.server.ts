import { randomUUID } from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"

export type AuditKind = "human" | "agent" | "system"

export type AuditEntry = {
  id: string
  at: string
  actor: string
  kind: AuditKind
  action: string
  detail: string
}

const AUDIT_PATH = path.resolve(process.cwd(), "data/audit-log.jsonl")
const MAX_ENTRIES = 500

export async function appendAudit(
  input: Omit<AuditEntry, "id" | "at">
): Promise<AuditEntry> {
  const entry: AuditEntry = {
    id: randomUUID(),
    at: new Date().toISOString(),
    actor: input.actor.slice(0, 80),
    kind: input.kind,
    action: input.action.slice(0, 160),
    detail: input.detail.slice(0, 1200),
  }
  await fs.mkdir(path.dirname(AUDIT_PATH), { recursive: true })
  await fs.appendFile(AUDIT_PATH, `${JSON.stringify(entry)}\n`, "utf8")
  return entry
}

export async function readAudit(limit = 100): Promise<AuditEntry[]> {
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
      } catch {
        // Lewati baris yang rusak
      }
    }
    return entries.slice(-Math.min(limit, MAX_ENTRIES)).reverse()
  } catch {
    return []
  }
}
