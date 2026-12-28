import type { Route } from "./+types/dashboard.audit"

import { data, redirect } from "react-router"
import { Bot, FileCheck2, History, UserCheck } from "lucide-react"

import { Button } from "~/components/ui/button"
import { readAudit } from "~/lib/audit-store.server"
import { formatWib } from "~/lib/live-types"
import {
  hasTable,
  isProductionMode,
  resolveUser,
  storeContext,
} from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Jejak Audit | TraceOrbit" },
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
  const entries = await readAudit(60, storeContext(resolved))
  return data(
    {
      entries,
      storage:
        resolved.user && (await hasTable(resolved, "audit_logs"))
          ? "supabase"
          : "lokal",
    },
    { headers: resolved.headers }
  )
}

export default function AuditPage({ loaderData }: Route.ComponentProps) {
  const { entries, storage } = loaderData

  return (
    <div className="h-full overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-4 py-8 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <FileCheck2 className="size-4" />
            <span className="text-xs tracking-wide">Jejak audit</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight">
            Setiap pertanyaan agent dan tinjauan manusia tercatat.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Catatan ditulis ke penyimpanan server saat agent menjawab atau saat
            analis menandai snapshot live sudah ditinjau. Tidak ada entri
            contoh. Data yang lebih dari 24 jam dibersihkan otomatis.
          </p>
          {entries.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href="/api/audit/export?format=csv" />}
              >
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href="/api/audit/export?format=json" />}
              >
                Export JSON
              </Button>
            </div>
          ) : null}
        </header>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-white/10 px-5 py-10 text-center">
            <History className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">Belum ada catatan</p>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              Buka peta live, lalu tanyakan sesuatu ke Trace AI atau tekan
              “Catat tinjauan”. Entri pertama akan muncul di sini.
            </p>
            <a
              href="/dashboard"
              className="mt-1 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              Buka peta live →
            </a>
          </div>
        ) : (
          <ol className="flex flex-col">
            {entries.map((entry, index) => {
              const last = index === entries.length - 1
              const Icon = entry.kind === "agent" ? Bot : UserCheck

              return (
                <li
                  key={entry.id}
                  className={`relative flex gap-3 ${last ? "" : "pb-5"}`}
                >
                  {last ? null : (
                    <span className="absolute top-7 bottom-0 left-[11px] w-px bg-white/10" />
                  )}
                  <span
                    className={`relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full ${
                      entry.kind === "agent"
                        ? "bg-white/[0.06] text-muted-foreground"
                        : "bg-white/90 text-black"
                    }`}
                  >
                    <Icon className="size-3" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium">{entry.actor}</span>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {formatWib(entry.at, { second: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-sm">{entry.action}</p>
                    {entry.detail ? (
                      <p className="whitespace-pre-line text-xs text-muted-foreground">
                        {entry.detail}
                      </p>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-muted-foreground">
          <span>
            {entries.length} catatan terbaru ·{" "}
            {storage === "supabase"
              ? "tersimpan di Supabase"
              : "tersimpan lokal di data/audit-log.jsonl"}
          </span>
          <a
            href="/dashboard"
            className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            ← Kembali ke peta
          </a>
        </div>
      </div>
    </div>
  )
}
