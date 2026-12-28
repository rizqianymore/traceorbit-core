import { describe, expect, it } from "vitest"

import {
  downsampleIndices,
  indexFromRatio,
  linePath,
} from "~/lib/product-chart-utils"
import { DEMO_QUAKES } from "~/lib/demo-quakes"
import { DEMO_MARKET_DATES, DEMO_MARKET_VALUES } from "~/lib/demo-market"
import {
  DEMO_MARKET_END,
  demoRangePoints,
  demoSeries,
} from "~/lib/product-demo"

describe("dataset pasar simulasi", () => {
  it("berisi 260 hari kerja unik dan berurutan", () => {
    expect(DEMO_MARKET_DATES).toHaveLength(260)
    expect(new Set(DEMO_MARKET_DATES).size).toBe(260)
    expect([...DEMO_MARKET_DATES]).toEqual(
      [...DEMO_MARKET_DATES].sort((a, b) => a.localeCompare(b))
    )
    for (const day of ["2026-12-24", "2026-12-23", "2026-12-22"]) {
      expect(DEMO_MARKET_DATES).toContain(day)
    }
  })

  it("memberi karakter berbeda untuk tiap instrumen", () => {
    for (const values of Object.values(DEMO_MARKET_VALUES)) {
      expect(values).toHaveLength(260)
      expect(values.every((value) => Number.isFinite(value) && value > 0)).toBe(
        true
      )
    }
    expect(demoSeries("usd-idr")).not.toEqual(demoSeries("eur-idr"))
    expect(demoSeries("eur-idr")).not.toEqual(demoSeries("sgd-idr"))

    const usd = demoSeries("usd-idr")
    const eur = demoSeries("eur-idr")
    expect(usd[0].v).not.toBe(usd.at(-1)!.v)
    expect(eur[0].v).not.toBe(eur.at(-1)!.v)
  })

  it("memfilter periode dari tanggal terakhir dataset, bukan jam perangkat", () => {
    const all = demoSeries("usd-idr")
    const month = demoRangePoints("usd-idr", "1b")
    const cutoff = new Date(`${DEMO_MARKET_END}T00:00:00Z`)
    cutoff.setUTCDate(cutoff.getUTCDate() - 30)
    const cutoffIso = cutoff.toISOString().slice(0, 10)

    expect(month.at(-1)!.t).toBe(DEMO_MARKET_END)
    expect(month[0].t >= cutoffIso).toBe(true)
    expect(month.length).toBeLessThan(all.length)
    expect(demoRangePoints("usd-idr", "1t")).toHaveLength(all.length)
  })
})

describe("dataset gempa simulasi", () => {
  it("berada di wilayah Indonesia dan tidak dipakai sebagai data aktual", () => {
    expect(DEMO_QUAKES.length).toBeGreaterThanOrEqual(20)
    for (const quake of DEMO_QUAKES) {
      expect(quake.isSimulation).toBe(true)
      expect(quake.longitude).toBeGreaterThanOrEqual(94)
      expect(quake.longitude).toBeLessThanOrEqual(142)
      expect(quake.latitude).toBeGreaterThanOrEqual(-12)
      expect(quake.latitude).toBeLessThanOrEqual(7.5)
      expect(quake.magnitude).toBeGreaterThan(3)
      expect(quake.depthKm).toBeGreaterThan(0)
    }
  })

  it("hanya punya tiga titik fokus untuk pulse", () => {
    expect(DEMO_QUAKES.filter((quake) => quake.focus)).toHaveLength(3)
  })
})

describe("downsampleIndices", () => {
  it("mempertahankan titik pertama, terakhir, dan urutan", () => {
    const indices = downsampleIndices(500, 200)
    expect(indices.length).toBeLessThanOrEqual(202)
    expect(indices[0]).toBe(0)
    expect(indices.at(-1)).toBe(499)
    expect(new Set(indices).size).toBe(indices.length)
    expect(indices).toEqual([...indices].sort((a, b) => a - b))
  })

  it("tidak mengubah seri yang sudah kecil", () => {
    expect(downsampleIndices(12, 200)).toEqual(
      Array.from({ length: 12 }, (_, index) => index)
    )
  })
})

describe("indexFromRatio", () => {
  it("membatasi rasio ke rentang data dan memilih titik terdekat", () => {
    expect(indexFromRatio(-1, 10)).toBe(0)
    expect(indexFromRatio(2, 10)).toBe(9)
    expect(indexFromRatio(0.5, 10)).toBe(5)
    expect(indexFromRatio(0.5, 0)).toBe(0)
  })
})

describe("linePath", () => {
  it("hanya memakai indeks yang diminta dan diawali M", () => {
    const path = linePath(
      [
        { x: 0, y: 10 },
        { x: 10, y: 5 },
        { x: 20, y: 8 },
      ],
      [0, 2]
    )
    expect(path.startsWith("M0.00")).toBe(true)
    expect(path).not.toContain("L10.00")
    expect(path).toContain("L20.00")
  })
})
