import type { Route } from "./+types/dashboard.eval"

import { data, redirect } from "react-router"
import {
  ClipboardCheck,
  History,
  MessageSquareText,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react"

import {
  readFeedback,
  summarizeFeedback,
  type FeedbackStats,
} from "~/lib/feedback-store.server"
import { formatWib } from "~/lib/live-types"
import {
  hasTable,
  isProductionMode,
  resolveUser,
  storeContext,
} from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Evaluasi AI | TraceOrbit" },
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
  const entries = await readFeedback(60, storeContext(resolved))
  return data(
    {
      entries,
      stats: summarizeFeedback(entries),
      storage:
        resolved.user && (await hasTable(resolved, "agent_feedback"))
          ? "supabase"
          : "lokal",
    },
    { headers: resolved.headers }
  )
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-medium tabular-nums">{value}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
        {hint}
      </p>
    </div>
  )
}

function StatsRow({ stats }: { stats: FeedbackStats }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Total penilaian"
        value={String(stats.total)}
        hint="Jumlah jawaban AI yang dinilai analis"
      />
      <StatCard
        label="Dinilai akurat"
        value={
          stats.accuracyPercent === null ? "-" : `${stats.accuracyPercent}%`
        }
        hint={`${stats.up} akurat · ${stats.down} perlu koreksi`}
      />
      <StatCard
        label="Koreksi masuk"
        value={String(stats.withCorrection)}
        hint="Koreksi dengan nilai/konteks yang diharapkan"
      />
      <StatCard
        label="Terakhir dinilai"
        value={
          stats.lastAt
            ? formatWib(stats.lastAt, { second: "2-digit" })
            : "Belum ada"
        }
        hint="Waktu WIB penilaian terakhir"
      />
    </div>
  )
}

export default function EvalPage({ loaderData }: Route.ComponentProps) {
  const { entries, stats, storage } = loaderData

  return (
    <div className="h-full overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-4 py-8 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ClipboardCheck className="size-4" />
            <span className="text-xs tracking-wide">Evaluasi AI</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight">
            Umpan balik manusia menjadi bahan evaluasi agent.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Setiap jawaban Trace AI di peta bisa dinilai akurat atau perlu
            koreksi. Penilaian dan koreksi tersimpan di server sebagai data
            evaluasi, bukan angka contoh. Data yang lebih dari 24 jam
            dibersihkan otomatis.
          </p>
        </header>

        <StatsRow stats={stats} />

        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-white/10 px-5 py-10 text-center">
            <History className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">Belum ada penilaian</p>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              Buka peta live, tanyakan sesuatu ke Trace AI, lalu tekan ikon
              jempol pada jawabannya. Penilaian pertama akan muncul di sini.
            </p>
            <a
              href="/dashboard"
              className="mt-1 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              Buka peta live →
            </a>
          </div>
        ) : (
          <ol className="flex flex-col gap-3">
            {entries.map((entry) => {
              const up = entry.verdict === "up"
              return (
                <li
                  key={entry.id}
                  className="flex flex-col gap-2 rounded-lg border border-white/10 bg-white/[0.02] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] ${
                        up
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {up ? (
                        <ThumbsUp className="size-3" />
                      ) : (
                        <ThumbsDown className="size-3" />
                      )}
                      {up ? "Akurat" : "Perlu koreksi"}
                    </span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {entry.actor} ·{" "}
                      {formatWib(entry.at, { second: "2-digit" })}
                    </span>
                  </div>
                  {entry.question ? (
                    <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MessageSquareText className="mt-0.5 size-3 shrink-0" />
                      <span className="break-words">{entry.question}</span>
                    </div>
                  ) : null}
                  <p className="line-clamp-3 text-xs leading-relaxed whitespace-pre-line text-muted-foreground/90">
                    {entry.reply}
                  </p>
                  {entry.correction ? (
                    <p className="rounded-md bg-amber-500/[0.06] px-2.5 py-2 text-xs leading-relaxed text-amber-200/90">
                      Koreksi: {entry.correction}
                    </p>
                  ) : null}
                </li>
              )
            })}
          </ol>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-muted-foreground">
          <span>
            {entries.length} penilaian terbaru ·{" "}
            {storage === "supabase"
              ? "tersimpan di Supabase"
              : "tersimpan lokal di data/feedback-log.jsonl"}
          </span>
          <span className="flex gap-3">
            <a
              href="/dashboard/audit"
              className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Jejak audit
            </a>
            <a
              href="/dashboard"
              className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              ← Kembali ke peta
            </a>
          </span>
        </div>
      </div>
    </div>
  )
}
