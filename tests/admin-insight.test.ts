import { describe, expect, it } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"

import { loadAdminInsight } from "~/lib/admin-insight.server"
import type { ResolvedUser } from "~/lib/supabase.server"

function resolvedWithRpc(
  rpc: () => Promise<{ data: unknown; error: { message: string } | null }>
): ResolvedUser {
  return {
    user: {
      id: "user-insight",
      email: "admin@contoh.id",
    } as ResolvedUser["user"],
    supabase: { rpc } as unknown as SupabaseClient,
    headers: new Headers(),
    configured: true,
  }
}

describe("loadAdminInsight", () => {
  it("menormalkan hasil RPC dan menandai skema siap", async () => {
    const result = await loadAdminInsight(
      resolvedWithRpc(async () => ({
        error: null,
        data: {
          generatedAt: "2026-01-01T00:00:00.000Z",
          counts: { auditLogs: 12, profiles: 3, feedback: 4 },
          roles: { admin: 1, analyst: 2 },
          audit: {
            total24h: 12,
            byKind: { human: 8, agent: 4 },
            hourly: [
              { at: 1767225600000, count: 3 },
              { at: 5, count: "2" },
            ],
            topActors: [{ actor: "Analis", count: 8 }],
            latest: [],
          },
          feedback: { total24h: 4, up: 3, down: 1, withCorrection: "1" },
          history: { total24h: 2, users24h: 1, lastAt: null },
          snapshots: { total48h: 4, latestLiveAt: null },
          members: [
            {
              id: "m-1",
              email: "admin@contoh.id",
              fullName: null,
              role: "admin",
              createdAt: "2025-12-01T00:00:00.000Z",
              audit24h: "6",
              lastAuditAt: null,
            },
          ],
        },
      }))
    )

    expect(result.schemaReady).toBe(true)
    expect(result.insight.source).toBe("supabase")
    expect(result.insight.counts.auditLogs).toBe(12)
    expect(result.insight.audit.byKind.agent).toBe(4)
    expect(result.insight.audit.hourly[0]).toEqual({
      at: 1767225600000,
      count: 3,
    })
    expect(result.insight.feedback.withCorrection).toBe(1)
    expect(result.insight.members[0].audit24h).toBe(6)
  })

  it("jatuh ke agregasi lokal bila fungsi belum ada", async () => {
    const result = await loadAdminInsight(
      resolvedWithRpc(async () => ({
        data: null,
        error: {
          message:
            "Could not find the function public.admin_insight in the schema cache",
        },
      }))
    )

    expect(result.schemaReady).toBe(false)
    expect(result.insight.source).toBe("lokal")
    expect(result.insight.audit.hourly).toHaveLength(24)
    expect(result.insight.members.map((member) => member.email)).toEqual([
      "admin@contoh.id",
    ])
  })

  it("tidak melempar saat RPC mengembalikan bentuk asing", async () => {
    const result = await loadAdminInsight(
      resolvedWithRpc(async () => ({
        error: null,
        data: { audit: "bukan objek", members: null, counts: 7 },
      }))
    )

    expect(result.insight.audit.total24h).toBe(0)
    expect(result.insight.members).toEqual([])
    expect(result.insight.counts).toEqual({})
  })
})
