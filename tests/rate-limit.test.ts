import { afterEach, describe, expect, it, vi } from "vitest"

import { rateLimit } from "~/lib/rate-limit.server"

afterEach(() => {
  vi.useRealTimers()
})

describe("rateLimit", () => {
  it("mengizinkan sampai batas lalu menolak", () => {
    const key = "test-basic:user:1"
    for (let index = 0; index < 3; index += 1) {
      const result = rateLimit(key, 3, 60_000)
      expect(result.allowed).toBe(true)
      expect(result.remaining).toBe(2 - index)
    }

    const blocked = rateLimit(key, 3, 60_000)
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0)
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60)
  })

  it("memulihkan kuota setelah jendela waktu lewat", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-28T10:00:00Z"))
    const key = "test-window:user:2"

    rateLimit(key, 2, 30_000)
    rateLimit(key, 2, 30_000)
    expect(rateLimit(key, 2, 30_000).allowed).toBe(false)

    vi.setSystemTime(new Date("2026-12-28T10:00:31Z"))
    const afterWindow = rateLimit(key, 2, 30_000)
    expect(afterWindow.allowed).toBe(true)
    expect(afterWindow.remaining).toBe(1)
  })

  it("menghitung bucket per key secara terpisah", () => {
    const a = "test-isolation:a"
    const b = "test-isolation:b"

    rateLimit(a, 1, 60_000)
    expect(rateLimit(a, 1, 60_000).allowed).toBe(false)
    expect(rateLimit(b, 1, 60_000).allowed).toBe(true)
  })

  it("retryAfter minimal satu detik", () => {
    const key = "test-retry:user:3"
    rateLimit(key, 1, 500)
    const blocked = rateLimit(key, 1, 500)
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1)
  })
})
