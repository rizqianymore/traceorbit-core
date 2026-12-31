import { describe, expect, it } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"

import {
  canWrite,
  invalidateRoleCache,
  isMemberRole,
  readOnlyDenial,
  resolveRole,
  roleRank,
} from "~/lib/roles.server"
import type { ResolvedUser } from "~/lib/supabase.server"

function resolvedWithRole(role: string, id = "user-v"): ResolvedUser {
  const supabase = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { role }, error: null }),
        }),
      }),
    }),
  } as unknown as SupabaseClient

  return {
    user: { id, email: "v@contoh.id" } as ResolvedUser["user"],
    supabase,
    headers: new Headers(),
    configured: true,
  }
}

describe("role helpers", () => {
  it("mengenali role yang valid", () => {
    expect(isMemberRole("admin")).toBe(true)
    expect(isMemberRole("analyst")).toBe(true)
    expect(isMemberRole("viewer")).toBe(true)
    expect(isMemberRole("owner")).toBe(false)
    expect(isMemberRole(null)).toBe(false)
  })

  it("mengurutkan hak akses", () => {
    expect(roleRank("admin")).toBeGreaterThan(roleRank("analyst"))
    expect(roleRank("analyst")).toBeGreaterThan(roleRank("viewer"))
  })

  it("hanya viewer yang tidak boleh menulis", () => {
    expect(canWrite("analyst")).toBe(true)
    expect(canWrite("admin")).toBe(true)
    expect(canWrite("viewer")).toBe(false)
  })
})

describe("resolveRole", () => {
  it("membaca role dari profil", async () => {
    await expect(
      resolveRole(resolvedWithRole("viewer", "user-a"))
    ).resolves.toBe("viewer")
  })

  it("memakai cache untuk user yang sama", async () => {
    const resolved = resolvedWithRole("admin", "user-b")
    await resolveRole(resolved)
    const supabase = resolved.supabase as unknown as {
      from: () => unknown
    }
    let calls = 0
    supabase.from = () => {
      calls += 1
      throw new Error("tidak boleh dipanggil lagi")
    }
    await expect(resolveRole(resolved)).resolves.toBe("admin")
    expect(calls).toBe(0)
  })

  it("invalidasi cache setelah role diubah", async () => {
    await resolveRole(resolvedWithRole("viewer", "user-c"))
    invalidateRoleCache("user-c")
    await expect(
      resolveRole(resolvedWithRole("analyst", "user-c"))
    ).resolves.toBe("analyst")
  })

  it("fail-closed ke viewer bila profil tidak terbaca atau role tidak valid", async () => {
    const resolved = {
      ...resolvedWithRole("analyst", "user-d"),
      supabase: {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: null,
                error: { message: "boom" },
              }),
            }),
          }),
        }),
      } as unknown as SupabaseClient,
    }
    await expect(resolveRole(resolved)).resolves.toBe("viewer")

    const invalidRole = {
      ...resolvedWithRole("analyst", "user-h"),
      supabase: {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { role: "superadmin" },
                error: null,
              }),
            }),
          }),
        }),
      } as unknown as SupabaseClient,
    }
    await expect(resolveRole(invalidRole)).resolves.toBe("viewer")
  })
})

describe("readOnlyDenial", () => {
  it("menolak viewer dengan 403", async () => {
    const response = await readOnlyDenial(resolvedWithRole("viewer", "user-e"))
    expect(response?.status).toBe(403)
  })

  it("mengizinkan analis dan admin", async () => {
    await expect(
      readOnlyDenial(resolvedWithRole("analyst", "user-f"))
    ).resolves.toBeNull()
    await expect(
      readOnlyDenial(resolvedWithRole("admin", "user-g"))
    ).resolves.toBeNull()
  })
})
