import { createColumnHelper } from "@tanstack/react-table"
import { ArrowUpDown } from "lucide-react"

import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import type { InsightMember } from "~/lib/admin-insight.server"
import type { MemberRole } from "~/lib/roles.server"

import type { DataTableFeatures } from "./data-table-features"

export const ROLE_LABEL: Record<MemberRole, string> = {
  admin: "Admin",
  analyst: "Analis",
  viewer: "Pengamat",
}

function relativeAge(value: string | null) {
  if (!value) return "belum ada"
  const age = Date.now() - new Date(value).getTime()
  if (!Number.isFinite(age)) return "tidak diketahui"
  if (age < 60_000) return "baru saja"
  const minutes = Math.round(age / 60_000)
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} jam lalu`
  return `${Math.round(hours / 24)} hari lalu`
}

const columnHelper = createColumnHelper<DataTableFeatures, InsightMember>()

export function createMemberColumns({
  currentUserId,
  draft,
  savingId,
  onDraftChange,
  onSave,
}: {
  currentUserId: string | null
  draft: Record<string, MemberRole>
  savingId: string | null
  onDraftChange: (memberId: string, role: MemberRole) => void
  onSave: (member: InsightMember) => void
}) {
  return columnHelper.columns([
    columnHelper.accessor("fullName", {
      header: "Nama",
      cell: ({ row }) => {
        const member = row.original
        const isSelf = member.id === currentUserId
        return (
          <span className="font-medium whitespace-nowrap">
            {member.fullName || member.email.split("@")[0]}
            {isSelf ? (
              <span className="ml-1.5 text-xs text-muted-foreground">
                (kamu)
              </span>
            ) : null}
          </span>
        )
      },
    }),
    columnHelper.accessor("email", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Email
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      filterFn: "includesString",
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {row.getValue("email")}
        </span>
      ),
    }),
    columnHelper.accessor("role", {
      header: "Role",
      cell: ({ row }) => {
        const member = row.original
        const isSelf = member.id === currentUserId
        const currentRole = draft[member.id] ?? member.role
        return (
          <select
            value={currentRole}
            disabled={isSelf || savingId === member.id}
            onChange={(event) =>
              onDraftChange(member.id, event.target.value as MemberRole)
            }
            className="h-8 w-28 rounded-md border border-border bg-card px-2 text-xs outline-none focus-visible:border-ring disabled:opacity-60"
          >
            {(["admin", "analyst", "viewer"] as const).map((value) => (
              <option key={value} value={value}>
                {ROLE_LABEL[value]}
              </option>
            ))}
          </select>
        )
      },
    }),
    columnHelper.accessor("audit24h", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Audit 24 jam
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="tabular-nums whitespace-nowrap">
          {row.original.audit24h}
        </span>
      ),
    }),
    columnHelper.accessor("lastAuditAt", {
      header: "Terakhir aktif",
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {relativeAge(row.original.lastAuditAt)}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      enableHiding: false,
      header: () => <div className="text-right">Aksi</div>,
      cell: ({ row }) => {
        const member = row.original
        const isSelf = member.id === currentUserId
        const currentRole = draft[member.id] ?? member.role
        const changed = currentRole !== member.role
        return (
          <div className="text-right">
            {isSelf ? (
              <Badge variant="outline">Tidak bisa diubah</Badge>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled={!changed || savingId === member.id}
                onClick={() => onSave(member)}
              >
                {savingId === member.id ? "Menyimpan…" : "Simpan"}
              </Button>
            )}
          </div>
        )
      },
    }),
  ])
}
