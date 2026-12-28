import { describe, expect, it } from "vitest"

import {
  accountRateLimitKey,
  checkAccountRateLimit,
} from "~/lib/request-guard.server"

describe("accountRateLimitKey", () => {
  it("menormalisasi email dan tidak menyimpan nilai mentah", () => {
    const key = accountRateLimitKey("login-account", "  Admin@Contoh.ID ")
    expect(key.startsWith("login-account:account:")).toBe(true)
    expect(key).not.toContain("@")
    expect(key).toBe(accountRateLimitKey("login-account", "admin@contoh.id"))
  })
})

describe("checkAccountRateLimit", () => {
  it("membatasi satu akun tanpa mengunci akun lain", () => {
    const scope = "test-login-account"
    const alice = "alice@contoh.id"
    const bob = "bob@contoh.id"

    expect(checkAccountRateLimit(scope, alice, 2, 60_000).allowed).toBe(true)
    expect(checkAccountRateLimit(scope, alice, 2, 60_000).allowed).toBe(true)
    expect(checkAccountRateLimit(scope, alice, 2, 60_000).allowed).toBe(false)

    expect(checkAccountRateLimit(scope, bob, 2, 60_000).allowed).toBe(true)
  })
})
