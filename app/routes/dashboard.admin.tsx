import type { Route } from "./+types/dashboard.admin"
import { useEffect, useMemo, useState } from "react"
import { data, redirect, useRevalidator } from "react-router"
import {
  Activity,
  Bot,
  Clock3,
  Database,
  RefreshCw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Users,
} from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  loadAdminInsight,
  type InsightMember,
} from "~/lib/admin-insight.server"
import { formatWib } from "~/lib/live-types"
import { resolveRole, type MemberRole } from "~/lib/roles.server"
import { isProductionMode, resolveUser } from "~/lib/supabase.server"

const ROLE_LABEL: Record<MemberRole, string> = {
  admin: "Admin",
  analyst: "Analis",
  viewer: "Pengamat",
}

const ROLE_HINT: Record<MemberRole, string> = {
  admin: "Kelola anggota dan semua data",
  analyst: "Analisis penuh dan menulis audit",
  viewer: "Hanya membaca data",
}

const KIND_LABEL: Record<string, string> = {
  human: "Manusia",
  agent: "Agent",
  system: "Sistem",
}

const chartConfig = {
  count: {
    label: "Catatan audit",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Admin panel | TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

function hourLabel(timestamp: number) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
  }).format(date)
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
      insight: loaded.insight,
      schemaReady: loaded.schemaReady,
      currentUserId: resolved.user?.id ?? null,
    },
    { headers: resolved.headers }
  )
}

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-lg bg-white/[0.03] p-4 ${className}`}>
      {children}
    </section>
  )
}

function Metric({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string
  value: string
  hint: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-white/[0.03] px-3 py-3">
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs">{label}</span>
        <Icon className="size-3.5" />
      </div>
      <span className="text-xl font-medium tabular-nums">{value}</span>
      <span className="text-[11px] leading-relaxed text-muted-foreground">
        {hint}
      </span>
    </div>
  )
}

export default function AdminPage({ loaderData }: Route.ComponentProps) {
  if (loaderData.forbidden) {
    return (
      <div className="h-full overflow-y-auto bg-[#121212]">
        <div className="mx-auto flex w-full max-w-none flex-col gap-4 px-4 py-10 sm:px-8">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="size-4" />
            <span className="text-xs tracking-wide">Admin panel</span>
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

  const { insight, schemaReady, currentUserId } = loaderData
  const revalidator = useRevalidator()
  const [rows, setRows] = useState<InsightMember[]>(insight.members)
  const [draft, setDraft] = useState<Record<string, MemberRole>>(() =>
    Object.fromEntries(
      insight.members.map((member) => [member.id, member.role])
    )
  )
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setRows(insight.members)
    setDraft(
      Object.fromEntries(
        insight.members.map((member) => [member.id, member.role])
      )
    )
  }, [insight.members])

  const roleCounts = useMemo(() => {
    return rows.reduce<Record<MemberRole, number>>(
      (total, member) => {
        total[member.role] += 1
        return total
      },
      { admin: 0, analyst: 0, viewer: 0 }
    )
  }, [rows])

  const hourly = useMemo(
    () =>
      insight.audit.hourly.map((point) => ({
        hour: hourLabel(point.at),
        count: point.count,
      })),
    [insight.audit.hourly]
  )

  const votes = insight.feedback.up + insight.feedback.down
  const accuracy =
    votes > 0 ? Math.round((insight.feedback.up / votes) * 100) : null

  const saveRole = async (member: InsightMember) => {
    const nextRole = draft[member.id] ?? member.role
    if (nextRole === member.role) return
    setSavingId(member.id)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: member.id, role: nextRole }),
      })
      const payload = (await response.json()) as {
        member?: { role: MemberRole }
        error?: string
      }
      if (!response.ok || !payload.member) {
        throw new Error(payload.error ?? "Gagal menyimpan role.")
      }
      setRows((previous) =>
        previous.map((row) =>
          row.id === member.id ? { ...row, role: payload.member!.role } : row
        )
      )
      setNotice(`Role ${member.email} diubah ke ${ROLE_LABEL[nextRole]}.`)
      revalidator.revalidate()
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Gagal menyimpan role."
      )
      setDraft((previous) => ({ ...previous, [member.id]: member.role }))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="h-full overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-4 py-8 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="size-4" />
            <span className="text-xs tracking-wide">Admin panel</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight">
            Kelola anggota dan baca analitiknya.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Role ditegakkan di server: pengamat hanya membaca, analis menulis
            audit dan bertanya ke agent, admin mengubah role. Angka di bawah
            dihitung langsung dari database, mengikuti jendela retensi.
          </p>
        </header>

        {!schemaReady ? (
          <div className="flex flex-col gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <p className="font-medium">
              {insight.source === "lokal"
                ? "Analitik memakai penyimpanan lokal"
                : "Fungsi analitik belum tersedia"}
            </p>
            <p className="text-xs leading-relaxed">
              {insight.source === "lokal"
                ? "Supabase belum aktif di server. Angka diambil dari file JSONL lokal dan panel anggota tidak bisa dimuat."
                : "Jalankan migrasi 0006_admin_insight.sql (atau supabase/schema.sql) di SQL Editor, lalu muat ulang halaman ini."}
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric
            label="Anggota"
            value={String(rows.length)}
            hint={`${roleCounts.admin} admin · ${roleCounts.analyst} analis · ${roleCounts.viewer} pengamat`}
            icon={Users}
          />
          <Metric
            label="Aktivitas 24 jam"
            value={String(insight.audit.total24h)}
            hint={
              insight.audit.total24h
                ? `${insight.audit.byKind.agent ?? 0} dari agent · ${insight.audit.byKind.human ?? 0} dari analis`
                : "Belum ada catatan audit"
            }
            icon={Activity}
          />
          <Metric
            label="Riwayat analisis 24 jam"
            value={String(insight.history.total24h)}
            hint={`${insight.history.users24h} pengguna aktif · terakhir ${relativeAge(insight.history.lastAt)}`}
            icon={Bot}
          />
          <Metric
            label="Penilaian AI 24 jam"
            value={String(insight.feedback.total24h)}
            hint={
              accuracy === null
                ? "Belum ada penilaian"
                : `${accuracy}% jempol naik · ${insight.feedback.withCorrection} koreksi`
            }
            icon={ThumbsUp}
          />
        </div>

        <Panel className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Aktivitas audit 24 jam</h2>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {insight.audit.total24h} catatan
            </span>
          </div>
          <ChartContainer config={chartConfig} className="h-40 w-full">
            <AreaChart data={hourly} margin={{ left: 8, right: 8, top: 8 }}>
              <defs>
                <linearGradient
                  id="fillAuditHourly"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="var(--color-count)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-count)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="hour"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={22}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              <Area
                dataKey="count"
                type="monotone"
                fill="url(#fillAuditHourly)"
                stroke="var(--color-count)"
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ChartContainer>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            {(["human", "agent", "system"] as const).map((kind) => (
              <span key={kind} className="tabular-nums">
                {KIND_LABEL[kind]}: {insight.audit.byKind[kind] ?? 0}
              </span>
            ))}
            <span>Jam WIB, bucket per jam</span>
          </div>
        </Panel>

        <div className="grid gap-3 lg:grid-cols-2">
          <Panel className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Aktor paling aktif</h2>
            </div>
            {insight.audit.topActors.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {insight.audit.topActors.map((entry) => {
                  const share =
                    insight.audit.total24h > 0
                      ? (entry.count / insight.audit.total24h) * 100
                      : 0
                  return (
                    <li
                      key={entry.actor}
                      className="flex flex-col gap-1 text-xs"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate">{entry.actor}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {entry.count}
                        </span>
                      </div>
                      <span className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <span
                          className="block h-full rounded-full bg-foreground/60"
                          style={{ width: `${Math.max(share, 2)}%` }}
                        />
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                Belum ada aktivitas dalam 24 jam terakhir.
              </p>
            )}
            {insight.audit.latest.length > 0 ? (
              <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-2">
                <span className="text-[11px] text-muted-foreground">
                  Catatan terakhir
                </span>
                <ul className="flex flex-col gap-1.5">
                  {insight.audit.latest.slice(0, 3).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-col text-xs leading-snug"
                    >
                      <span className="line-clamp-1">{entry.action}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {entry.actor} · {relativeAge(entry.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Panel>

          <Panel className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Database className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Kesegaran data</h2>
            </div>
            <dl className="flex flex-col gap-2 text-xs">
              {[
                {
                  label: "Snapshot live",
                  value: relativeAge(insight.snapshots.latestLiveAt),
                  hint: formatWib(insight.snapshots.latestLiveAt, {
                    second: "2-digit",
                  }),
                },
                {
                  label: "Snapshot ekonomi",
                  value: relativeAge(insight.snapshots.latestEconomyAt),
                  hint: formatWib(insight.snapshots.latestEconomyAt, {
                    second: "2-digit",
                  }),
                },
                {
                  label: "Arsip 48 jam",
                  value: `${insight.snapshots.total48h} snapshot`,
                  hint: `Bucket rate limit: ${insight.counts.rateLimitBuckets ?? 0}`,
                },
                {
                  label: "Baris tersimpan",
                  value: `${insight.counts.auditLogs ?? 0} audit · ${insight.counts.feedback ?? 0} feedback`,
                  hint: `Riwayat: ${insight.counts.history ?? 0} · retensi ${insight.retentionHours} jam`,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-baseline justify-between gap-3"
                >
                  <div className="flex min-w-0 flex-col">
                    <dt className="text-muted-foreground">{item.label}</dt>
                    <dd className="text-[11px] text-muted-foreground/70">
                      {item.hint}
                    </dd>
                  </div>
                  <span className="whitespace-nowrap tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock3 className="size-3" />
                Dihitung {relativeAge(insight.generatedAt)}
              </span>
              <button
                type="button"
                onClick={() => revalidator.revalidate()}
                className="inline-flex items-center gap-1 underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                <RefreshCw
                  className={`size-3 ${revalidator.state === "loading" ? "animate-spin" : ""}`}
                />
                Muat ulang
              </button>
            </div>
          </Panel>
        </div>

        <Panel className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Mutu jawaban AI</h2>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {insight.feedback.withCorrection} koreksi dari{" "}
              {insight.feedback.total24h} penilaian
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <ThumbsUp className="size-3.5 text-emerald-400" />
              <span className="tabular-nums">{insight.feedback.up} naik</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ThumbsDown className="size-3.5 text-red-400" />
              <span className="tabular-nums">
                {insight.feedback.down} turun
              </span>
            </span>
            <span className="text-muted-foreground">
              {accuracy === null
                ? "Belum ada penilaian 24 jam terakhir"
                : `${accuracy}% penilaian positif`}
            </span>
          </div>
          {insight.feedback.latest.length > 0 ? (
            <ul className="flex flex-col divide-y divide-white/[0.06]">
              {insight.feedback.latest.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-1 py-2">
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Badge
                      variant={entry.verdict === "up" ? "secondary" : "outline"}
                    >
                      {entry.verdict === "up" ? "naik" : "turun"}
                    </Badge>
                    <span>{entry.actor}</span>
                    <span className="tabular-nums">
                      {formatWib(entry.at, { second: "2-digit" })}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs">
                    {entry.question || "—"}
                  </p>
                  {entry.correction ? (
                    <p className="text-[11px] leading-relaxed text-amber-300/80">
                      Koreksi: {entry.correction}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">
              Belum ada penilaian dalam 24 jam terakhir.
            </p>
          )}
        </Panel>

        <Panel className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Anggota dan role</h2>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {rows.length} akun
            </span>
          </div>

          {rows.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Anggota</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Aktivitas
                  </TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((member) => {
                  const isSelf = member.id === currentUserId
                  const currentRole = draft[member.id] ?? member.role
                  const changed = currentRole !== member.role
                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {member.fullName || member.email.split("@")[0]}
                            {isSelf ? (
                              <span className="ml-1.5 text-xs text-muted-foreground">
                                (kamu)
                              </span>
                            ) : null}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {member.email}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <select
                            value={currentRole}
                            disabled={isSelf || savingId === member.id}
                            onChange={(event) =>
                              setDraft((previous) => ({
                                ...previous,
                                [member.id]: event.target.value as MemberRole,
                              }))
                            }
                            className="h-8 w-28 rounded-md border border-border bg-card px-2 text-xs outline-none focus-visible:border-ring disabled:opacity-60"
                          >
                            {(["admin", "analyst", "viewer"] as const).map(
                              (value) => (
                                <option key={value} value={value}>
                                  {ROLE_LABEL[value]}
                                </option>
                              )
                            )}
                          </select>
                          <span className="text-[11px] text-muted-foreground">
                            {ROLE_HINT[currentRole]}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                        <div className="flex flex-col">
                          <span className="tabular-nums">
                            {member.audit24h} catatan · 24 jam
                          </span>
                          <span className="text-[11px]">
                            {relativeAge(member.lastAuditAt)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {isSelf ? (
                          <Badge variant="outline">Tidak bisa diubah</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!changed || savingId === member.id}
                            onClick={() => void saveRole(member)}
                          >
                            {savingId === member.id ? "Menyimpan…" : "Simpan"}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-lg bg-white/[0.03] px-5 py-10 text-center">
              <Users className="size-5 text-muted-foreground" />
              <p className="text-sm font-medium">Belum ada anggota</p>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                Profil dibuat otomatis saat akun mendaftar atau di-seed.
              </p>
            </div>
          )}
        </Panel>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[11px] text-muted-foreground">
          <span>
            Sumber:{" "}
            {insight.source === "supabase"
              ? "Supabase (RPC admin_insight)"
              : "penyimpanan lokal"}{" "}
            · dibuat {formatWib(insight.generatedAt, { second: "2-digit" })}
          </span>
        </div>

        {notice ? <p className="text-xs text-emerald-400">{notice}</p> : null}
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
    </div>
  )
}
