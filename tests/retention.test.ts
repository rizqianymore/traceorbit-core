import { describe, expect, it } from "vitest"

import {
  RETENTION_MS,
  isExpiredAt,
  pruneExpiredEntries,
} from "~/lib/retention.server"

const NOW = Date.parse("2026-12-28T12:00:00Z")

describe("isExpiredAt", () => {
  it("menandai entri lebih tua dari retensi", () => {
    const old = new Date(NOW - RETENTION_MS - 1000).toISOString()
    expect(isExpiredAt(old, NOW)).toBe(true)
  })

  it("menyisakan entri di dalam retensi", () => {
    const fresh = new Date(NOW - 60_000).toISOString()
    expect(isExpiredAt(fresh, NOW)).toBe(false)
  })

  it("membuang timestamp tidak valid", () => {
    expect(isExpiredAt("bukan-tanggal", NOW)).toBe(true)
  })
})

describe("pruneExpiredEntries", () => {
  it("membuang entri kedaluwarsa dan timestamp rusak", () => {
    const entries = [
      { at: new Date(NOW - RETENTION_MS - 1).toISOString(), id: "lama" },
      { at: new Date(NOW - 1000).toISOString(), id: "baru" },
      { at: "rusak", id: "rusak" },
    ]
    const pruned = pruneExpiredEntries(entries, NOW)
    expect(pruned.map((entry) => entry.id)).toEqual(["baru"])
  })
})
