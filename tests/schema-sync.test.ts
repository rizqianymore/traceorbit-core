import fs from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vitest"

// @ts-expect-error — skrip mjs tanpa deklarasi tipe
import { bundleSchema } from "../scripts/bundle-migrations.mjs"

describe("schema.sql", () => {
  it("sama dengan hasil gabungan migrasi (tidak ada drift)", () => {
    const root = process.cwd()
    const generated = bundleSchema(root) as { text: string }
    const onDisk = fs.readFileSync(
      path.join(root, "supabase", "schema.sql"),
      "utf8"
    )
    expect(onDisk).toBe(generated.text)
  })

  it("memuat tabel yang dipakai kode", () => {
    const text = fs.readFileSync(
      path.join(process.cwd(), "supabase", "schema.sql"),
      "utf8"
    )
    for (const table of [
      "profiles",
      "audit_logs",
      "agent_feedback",
      "analysis_history",
      "snapshots",
      "rate_limit_buckets",
    ]) {
      expect(text).toContain(`public.${table}`)
    }
    expect(text).toContain("public.hit_rate_limit")
    expect(text).toContain("public.cleanup_expired_data")
  })

  it("rate limit menolak bucket user lain dan parameter ekstrem", () => {
    const text = fs.readFileSync(
      path.join(process.cwd(), "supabase", "schema.sql"),
      "utf8"
    )
    expect(text).toContain("bucket key mismatch")
    expect(text).toContain("bucket key too long")
    expect(text).toContain("invalid window")
  })

  it("menyertakan fungsi admin dan role", () => {
    const text = fs.readFileSync(
      path.join(process.cwd(), "supabase", "schema.sql"),
      "utf8"
    )
    expect(text).toContain("public.admin_list_members")
    expect(text).toContain("public.admin_set_member_role")
    expect(text).toContain("cannot change own role")
    expect(text).toContain("public.admin_insight")
    expect(text).toContain("snapshotWindowHours")
  })
})
