import { describe, expect, it } from "vitest"

import {
  agentRequestSchema,
  auditRequestSchema,
  feedbackRequestSchema,
  issueMessage,
  memberStatusSchema,
  uuidParamSchema,
} from "~/lib/api-schemas"

describe("agentRequestSchema", () => {
  it("menerima pesan dan konteks filter", () => {
    const parsed = agentRequestSchema.safeParse({
      message: "  Analisis Selat Malaka  ",
      context: { filter: " berita ", sumberLain: "diabaikan" },
    })
    expect(parsed.success).toBe(true)
    if (!parsed.success) return
    expect(parsed.data.message).toBe("Analisis Selat Malaka")
    expect(parsed.data.context?.filter).toBe(" berita ")
  })

  it("menolak pesan kosong", () => {
    const parsed = agentRequestSchema.safeParse({ message: "   " })
    expect(parsed.success).toBe(false)
    if (parsed.success) return
    expect(issueMessage(parsed.error)).toContain("tidak boleh kosong")
  })

  it("menolak pesan lebih dari 2000 karakter", () => {
    const parsed = agentRequestSchema.safeParse({ message: "x".repeat(2001) })
    expect(parsed.success).toBe(false)
  })
})

describe("feedbackRequestSchema", () => {
  it("menerima verdict dan reply", () => {
    const parsed = feedbackRequestSchema.safeParse({
      verdict: "down",
      reply: "Angka tidak sesuai",
    })
    expect(parsed.success).toBe(true)
    if (!parsed.success) return
    expect(parsed.data.question).toBe("")
    expect(parsed.data.correction).toBe("")
  })

  it("menolak verdict lain", () => {
    const parsed = feedbackRequestSchema.safeParse({
      verdict: "netral",
      reply: "isi",
    })
    expect(parsed.success).toBe(false)
  })

  it("menolak reply kosong", () => {
    expect(
      feedbackRequestSchema.safeParse({ verdict: "up", reply: "   " }).success
    ).toBe(false)
  })
})

describe("auditRequestSchema", () => {
  it("memangkas spasi aksi", () => {
    const parsed = auditRequestSchema.safeParse({
      action: "  Tinjau snapshot  ",
    })
    expect(parsed.success).toBe(true)
    if (!parsed.success) return
    expect(parsed.data.action).toBe("Tinjau snapshot")
    expect(parsed.data.detail).toBe("")
  })

  it("menolak aksi lebih dari 160 karakter", () => {
    expect(
      auditRequestSchema.safeParse({ action: "a".repeat(161) }).success
    ).toBe(false)
  })

  it("menolak body kosong", () => {
    expect(auditRequestSchema.safeParse({}).success).toBe(false)
  })
})

describe("memberStatusSchema & uuidParamSchema", () => {
  const validId = "550e8400-e29b-41d4-a716-446655440000"

  it("menerima UUID dan status yang valid", () => {
    expect(
      memberStatusSchema.safeParse({ userId: validId, status: "approved" })
        .success
    ).toBe(true)
    expect(uuidParamSchema.safeParse(validId).success).toBe(true)
  })

  it("menolak UUID tidak valid dan status di luar enum", () => {
    expect(
      memberStatusSchema.safeParse({ userId: "bukan-uuid", status: "approved" })
        .success
    ).toBe(false)
    expect(
      memberStatusSchema.safeParse({ userId: validId, status: "active" })
        .success
    ).toBe(false)
    expect(uuidParamSchema.safeParse("bukan-uuid").success).toBe(false)
  })
})
