import { describe, expect, it, vi } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"

import { hitRateLimitDb } from "~/lib/rate-limit-db.server"

function fakeClient(rpc: ReturnType<typeof vi.fn>) {
  return { rpc } as unknown as SupabaseClient
}

describe("hitRateLimitDb", () => {
  it("meneruskan hasil RPC ke RateLimitResult", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: { allowed: true, remaining: 3, retry_after_seconds: 0 },
      error: null,
    })
    const result = await hitRateLimitDb(
      fakeClient(rpc),
      "agent:user:1",
      5,
      60_000
    )
    expect(result).toEqual({
      allowed: true,
      remaining: 3,
      retryAfterSeconds: 0,
    })
    expect(rpc).toHaveBeenCalledWith("hit_rate_limit", {
      p_key: "agent:user:1",
      p_limit: 5,
      p_window_seconds: 60,
    })
  })

  it("membaca bentuk array dari PostgREST", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [{ allowed: false, remaining: 0, retry_after_seconds: 12 }],
      error: null,
    })
    const result = await hitRateLimitDb(fakeClient(rpc), "key", 1, 30_000)
    expect(result?.allowed).toBe(false)
    expect(result?.retryAfterSeconds).toBe(12)
  })

  it("mengembalikan null saat RPC gagal (fallback in-memory)", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "PGRST202", message: "function not found" },
    })
    expect(await hitRateLimitDb(fakeClient(rpc), "key", 1, 60_000)).toBeNull()
  })

  it("mengembalikan null untuk payload tak terduga", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null })
    expect(await hitRateLimitDb(fakeClient(rpc), "key", 1, 60_000)).toBeNull()
  })
})
