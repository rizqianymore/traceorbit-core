import { describe, expect, it } from "vitest"

import { requireCronSecret } from "~/lib/cron.server"

function cronRequest(token?: string) {
  return new Request("https://traceorbit.test/api/cron/snapshot", {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
  })
}

describe("requireCronSecret", () => {
  it("fail-closed bila CRON_SECRET belum diatur", async () => {
    delete process.env.CRON_SECRET
    const response = requireCronSecret(cronRequest("apa-saja"))
    expect(response?.status).toBe(503)
  })

  it("menolak secret terlalu pendek", () => {
    process.env.CRON_SECRET = "pendek"
    expect(requireCronSecret(cronRequest("pendek"))?.status).toBe(503)
  })

  it("menolak token yang salah", () => {
    process.env.CRON_SECRET = "rahasia-cron-yang-panjang"
    expect(requireCronSecret(cronRequest("salah"))?.status).toBe(401)
    expect(requireCronSecret(cronRequest())?.status).toBe(401)
  })

  it("menerima token yang cocok", () => {
    process.env.CRON_SECRET = "rahasia-cron-yang-panjang"
    expect(
      requireCronSecret(cronRequest("rahasia-cron-yang-panjang"))
    ).toBeNull()
  })

  it("menerima header x-cron-secret", () => {
    process.env.CRON_SECRET = "rahasia-cron-yang-panjang"
    const request = new Request("https://traceorbit.test/api/cron/snapshot", {
      method: "POST",
      headers: { "x-cron-secret": "rahasia-cron-yang-panjang" },
    })
    expect(requireCronSecret(request)).toBeNull()
  })
})
