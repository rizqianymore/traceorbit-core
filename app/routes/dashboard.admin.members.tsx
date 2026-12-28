import type { Route } from "./+types/dashboard.admin.members"
import { useEffect, useMemo, useState } from "react"
import { data, Link, redirect } from "react-router"
import { ArrowLeft, ShieldCheck, Users } from "lucide-react"

import { DataTable } from "~/components/admin/data-table"
import {
  createMemberColumns,
  ROLE_LABEL,
} from "~/components/admin/members-columns"
import {
  loadAdminInsight,
  type InsightMember,
} from "~/lib/admin-insight.server"
import { resolveRole, type MemberRole } from "~/lib/roles.server"
import { isProductionMode, resolveUser } from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Anggota dan role | TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  if (!resolved.configured && isProductionMode()) {
    throw redirect("/login?error=supabase_not_configured", {
      headers: resolved.headers,
    })
  }
  if (resolved.configured && !resolved.user) {
    throw redirect("/login", { headers: resolved.headers })
  }

  const role = await resolveRole(resolved)
  if (role !== "admin") {
    return data(
      { forbidden: true as const, role },
      { headers: resolved.headers }
    )
  }

  const loaded = await loadAdminInsight(resolved)
  return data(
    {
      forbidden: false as const,
      role,
      members: loaded.insight.members,
      currentUserId: resolved.user?.id ?? null,
    },
    { headers: resolved.headers }
  )
}

export default function AdminMembersPage({ loaderData }: Route.ComponentProps) {
  if (loaderData.forbidden) {
    return (
      <div className="h-full overflow-y-auto bg-[#121212]">
        <div className="mx-auto flex w-full max-w-none flex-col gap-4 px-4 py-10 sm:px-8">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="size-4" />
            <span className="text-xs tracking-wide">Anggota dan role</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight">
            Halaman ini khusus admin.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Akun kamu masuk sebagai {ROLE_LABEL[loaderData.role]}. Minta admin
            menaikkan role lewat panel ini bila perlu akses kelola anggota.
          </p>
        </div>
      </div>
    )
  }

  const { members, currentUserId } = loaderData
  const [rows, setRows] = useState<InsightMember[]>(members)
  const [draft, setDraft] = useState<Record<string, MemberRole>>(() =>
    Object.fromEntries(members.map((member) => [member.id, member.role]))
  )
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setRows(members)
    setDraft(
      Object.fromEntries(members.map((member) => [member.id, member.role]))
    )
  }, [members])

  async function saveRole(member: InsightMember) {
    const nextRole = draft[member.id] ?? member.role
    if (nextRole === member.role) return
    setSavingId(member.id)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: member.id, role: nextRole }),
      })
      const payload = (await response.json()) as {
        ok?: boolean
        error?: string
      }
      if (!response.ok || !payload.ok) {
        setError(payload.error || "Gagal menyimpan role.")
        return
      }
      setRows((previous) =>
        previous.map((item) =>
          item.id === member.id ? { ...item, role: nextRole } : item
        )
      )
      setNotice(
        `Role ${member.fullName || member.email} diperbarui ke ${ROLE_LABEL[nextRole]}.`
      )
    } catch {
      setError("Koneksi gagal saat menyimpan role.")
    } finally {
      setSavingId(null)
    }
  }

  const columns = useMemo(
    () =>
      createMemberColumns({
        currentUserId,
        draft,
        savingId,
        onDraftChange: (memberId, nextRole) =>
          setDraft((previous) => ({ ...previous, [memberId]: nextRole })),
        onSave: (member) => void saveRole(member),
      }),
    [currentUserId, draft, savingId]
  )

  return (
    <div className="h-full overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Link
              to="/dashboard/admin"
              className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Kembali ke admin panel
            </Link>
            <div className="flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              <h1 className="text-2xl font-medium tracking-tight">
                Anggota dan role
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Kelola hak akses setiap akun di ruang kerja TraceOrbit.
            </p>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {rows.length} akun
          </span>
        </div>

        <DataTable
          columns={columns}
          data={rows}
          filterColumn="email"
          filterPlaceholder="Cari email anggota..."
          columnLabels={{
            fullName: "Nama",
            email: "Email",
            role: "Role",
            audit24h: "Audit 24 jam",
            lastAuditAt: "Terakhir aktif",
          }}
          emptyMessage="Belum ada anggota yang cocok."
        />

        {notice ? <p className="text-xs text-emerald-400">{notice}</p> : null}
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
    </div>
  )
}
