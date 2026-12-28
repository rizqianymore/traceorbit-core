import type { Route } from "./+types/api.live.stream"

import { getEconomySnapshot } from "~/lib/economy-data.server"
import { getLiveSnapshot } from "~/lib/live-data.server"
import {
  checkRateLimitAsync,
  rateLimitResponse,
} from "~/lib/request-guard.server"
import {
  requireApiUser,
  resolveUser,
  withAuthHeaders,
} from "~/lib/supabase.server"

const CONNECT_LIMIT = 12
const CONNECT_WINDOW_MS = 60_000
const LIVE_INTERVAL_MS = 20_000
const ECONOMY_INTERVAL_MS = 45_000
const HEARTBEAT_MS = 15_000
const MAX_CONNECTION_MS = 15 * 60_000
const MAX_STREAMS_PER_USER = 4
const MAX_STREAMS_TOTAL = 400

// Koneksi SSE berumur panjang, jadi rate limit per-menit saja tidak cukup.
const activeByUser = new Map<string, number>()
let activeTotal = 0

function acquireStreamSlot(key: string) {
  if (activeTotal >= MAX_STREAMS_TOTAL) return false
  const current = activeByUser.get(key) ?? 0
  if (current >= MAX_STREAMS_PER_USER) return false
  activeByUser.set(key, current + 1)
  activeTotal += 1
  return true
}

function releaseStreamSlot(key: string) {
  const current = activeByUser.get(key) ?? 0
  if (current <= 1) activeByUser.delete(key)
  else activeByUser.set(key, current - 1)
  if (activeTotal > 0) activeTotal -= 1
}

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const limit = await checkRateLimitAsync(
    resolved,
    request,
    "live-stream",
    CONNECT_LIMIT,
    CONNECT_WINDOW_MS
  )
  if (!limit.allowed) {
    return withAuthHeaders(rateLimitResponse(limit), resolved.headers)
  }

  const url = new URL(request.url)
  const kind = url.searchParams.get("kind") === "economy" ? "economy" : "live"
  const includeNews = url.searchParams.get("news") === "1"
  const intervalMs = kind === "economy" ? ECONOMY_INTERVAL_MS : LIVE_INTERVAL_MS

  const slotKey = resolved.user?.id ?? "anon"
  if (!acquireStreamSlot(slotKey)) {
    return withAuthHeaders(
      Response.json(
        { error: "Terlalu banyak koneksi live terbuka. Tutup tab lain dulu." },
        {
          status: 429,
          headers: {
            "Retry-After": "30",
            "Cache-Control": "no-store",
          },
        }
      ),
      resolved.headers
    )
  }

  let released = false
  let safety: ReturnType<typeof setTimeout> | undefined
  const release = () => {
    if (released) return
    released = true
    if (safety) clearTimeout(safety)
    releaseStreamSlot(slotKey)
  }
  safety = setTimeout(release, MAX_CONNECTION_MS + 60_000)

  const encoder = new TextEncoder()
  let interval: ReturnType<typeof setInterval> | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let deadline: ReturnType<typeof setTimeout> | undefined
  let aborted = false

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (chunk: string) => {
        if (aborted) return
        try {
          controller.enqueue(encoder.encode(chunk))
        } catch {
          stop()
        }
      }

      const send = (event: string, data: unknown) => {
        write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
      }

      const stop = () => {
        if (aborted) return
        aborted = true
        if (interval) clearInterval(interval)
        if (heartbeat) clearInterval(heartbeat)
        if (deadline) clearTimeout(deadline)
        release()
        try {
          controller.close()
        } catch {}
      }

      const push = async () => {
        if (aborted) return
        try {
          const snapshot =
            kind === "economy"
              ? await getEconomySnapshot()
              : await getLiveSnapshot({ includeNews })
          if (aborted) return
          send("snapshot", {
            kind,
            at: new Date().toISOString(),
            snapshot,
          })
        } catch (error) {
          send("error", {
            at: new Date().toISOString(),
            message:
              error instanceof Error ? error.message : "Gagal memuat snapshot.",
          })
        }
      }

      write(`retry: ${intervalMs}\n\n`)
      await push()

      if (aborted) return
      interval = setInterval(() => void push(), intervalMs)
      heartbeat = setInterval(
        () => write(`: ping ${Date.now()}\n\n`),
        HEARTBEAT_MS
      )
      deadline = setTimeout(stop, MAX_CONNECTION_MS)

      request.signal.addEventListener("abort", stop, { once: true })
    },
    cancel() {
      aborted = true
      if (interval) clearInterval(interval)
      if (heartbeat) clearInterval(heartbeat)
      if (deadline) clearTimeout(deadline)
      release()
    },
  })

  const headers = new Headers({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  })
  for (const [key, value] of resolved.headers.entries()) {
    if (key.toLowerCase() !== "cache-control") headers.set(key, value)
  }

  return new Response(stream, { headers })
}
