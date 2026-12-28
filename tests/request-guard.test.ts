import { describe, expect, it } from "vitest"

import {
  checkRateLimit,
  isSameOrigin,
  readFormData,
  readJsonBody,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"

const ORIGIN = "https://traceorbit.test"

function postRequest(headers: Record<string, string> = {}, body?: string) {
  return new Request(`${ORIGIN}/api/agent`, {
    method: "POST",
    headers,
    body,
  })
}

describe("isSameOrigin", () => {
  it("menerima origin yang sama", () => {
    expect(
      isSameOrigin(
        postRequest({ origin: ORIGIN, "content-type": "application/json" })
      )
    ).toBe(true)
  })

  it("menolak origin lain", () => {
    expect(
      isSameOrigin(
        postRequest({
          origin: "https://evil.test",
          "content-type": "application/json",
        })
      )
    ).toBe(false)
  })

  it("menerima request tanpa origin/referer (klien non-browser)", () => {
    expect(isSameOrigin(postRequest())).toBe(true)
  })

  it("menolak referer lintas origin", () => {
    expect(
      isSameOrigin(postRequest({ referer: "https://evil.test/halaman" }))
    ).toBe(false)
  })
})

describe("rejectCrossOrigin", () => {
  it("mengembalikan 403 untuk origin asing", async () => {
    const response = rejectCrossOrigin(
      postRequest({ origin: "https://evil.test" })
    )
    expect(response?.status).toBe(403)
    const payload = (await response?.json()) as { error?: string }
    expect(payload.error).toContain("lintas origin")
  })

  it("tidak mengembalikan respons untuk origin sama", () => {
    expect(rejectCrossOrigin(postRequest({ origin: ORIGIN }))).toBeNull()
  })
})

describe("readJsonBody", () => {
  it("mengurai JSON valid", async () => {
    const result = await readJsonBody<{ message: string }>(
      postRequest({ "content-type": "application/json" }, '{"message":"halo"}')
    )
    expect(result.error).toBeNull()
    expect(result.data?.message).toBe("halo")
  })

  it("menolak JSON rusak", async () => {
    const result = await readJsonBody(
      postRequest({ "content-type": "application/json" }, "{rusak")
    )
    expect(result.error?.status).toBe(400)
  })

  it("menolak Content-Type bukan JSON untuk body berisi", async () => {
    const result = await readJsonBody(
      postRequest({ "content-type": "text/plain" }, '{"message":"halo"}')
    )
    expect(result.error?.status).toBe(415)
  })

  it("menerima application/json dengan parameter charset", async () => {
    const result = await readJsonBody(
      postRequest(
        { "content-type": "application/json; charset=utf-8" },
        '{"message":"halo"}'
      )
    )
    expect(result.error).toBeNull()
  })

  it("mengembalikan objek kosong untuk body kosong", async () => {
    const result = await readJsonBody(postRequest({}))
    expect(result.error).toBeNull()
    expect(result.data).toEqual({})
  })

  it("menolak body melebihi batas", async () => {
    const big = JSON.stringify({ message: "x".repeat(200) })
    const result = await readJsonBody(
      postRequest({ "content-type": "application/json" }, big),
      64
    )
    expect(result.error?.status).toBe(413)
  })
})

describe("readFormData", () => {
  it("mengurai form urlencoded", async () => {
    const result = await readFormData(
      postRequest(
        { "content-type": "application/x-www-form-urlencoded" },
        "email=a%40b.test&password=rahasia"
      )
    )
    expect(result.error).toBeNull()
    expect(result.data?.get("email")).toBe("a@b.test")
  })
})

describe("checkRateLimit", () => {
  it("memakai user id sebagai kunci bila ada sesi", () => {
    const request = postRequest({ "x-forwarded-for": "203.0.113.7" })
    const first = checkRateLimit(request, "user-abc", "unit", 2, 60_000)
    expect(first.allowed).toBe(true)
    const second = checkRateLimit(request, "user-abc", "unit", 2, 60_000)
    expect(second.allowed).toBe(true)
    expect(checkRateLimit(request, "user-abc", "unit", 2, 60_000).allowed).toBe(
      false
    )
  })
})
