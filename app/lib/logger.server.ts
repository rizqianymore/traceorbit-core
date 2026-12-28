import { randomUUID } from "node:crypto"

export type LogLevel = "debug" | "info" | "warn" | "error"
export type LogFields = Record<string, unknown>

const ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

function threshold(): number {
  const raw = (process.env.LOG_LEVEL ?? "info").toLowerCase()
  return ORDER[raw as LogLevel] ?? ORDER.info
}

// Log terstruktur satu baris JSON, siap dikonsumsi journald/Loki/Datadog.
export function log(level: LogLevel, event: string, fields: LogFields = {}) {
  if (process.env.NODE_ENV === "test") return
  if (ORDER[level] < threshold()) return

  const entry = {
    level,
    event,
    at: new Date().toISOString(),
    ...fields,
  }
  const line = JSON.stringify(entry)
  if (level === "error") console.error(line)
  else if (level === "warn") console.warn(line)
  else console.info(line)
}

export function logError(
  event: string,
  error: unknown,
  fields: LogFields = {}
) {
  log("error", event, {
    ...fields,
    error:
      error instanceof Error
        ? { name: error.name, message: error.message, stack: error.stack }
        : String(error),
  })
}

export function newRequestId() {
  return randomUUID()
}
