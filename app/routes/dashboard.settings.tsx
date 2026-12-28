import type { Route } from "./+types/dashboard.settings"

import { data, Form, redirect } from "react-router"
import {
  CheckCircle2,
  Database,
  LogOut,
  Settings,
  ShieldCheck,
  XCircle,
} from "lucide-react"

import { Button } from "~/components/ui/button"
import { loadServerEnv } from "~/lib/env.server"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import { getLiveConfig, getLiveSnapshot } from "~/lib/live-data.server"
import { formatWib } from "~/lib/live-types"
import {
  checkSchema,
  isProductionMode,
  resolveUser,
  supabaseProjectUrl,
} from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Pengaturan | TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  loadServerEnv()

  const resolved = await resolveUser(request)
  if (!resolved.configured && isProductionMode()) {
    throw redirect("/login?error=supabase_not_configured", {
      headers: resolved.headers,
    })
  }
  if (resolved.configured && !resolved.user) {
    throw redirect("/login", { headers: resolved.headers })
  }

  const [snapshot, config, economy, schema] = await Promise.all([
    getLiveSnapshot({ includeNews: true }),
    Promise.resolve(getLiveConfig()),
    getEconomySnapshot(),
    checkSchema(resolved),
  ])

  return data(
    {
      config,
      snapshot,
      economy,
      ai: {
        configured: Boolean(process.env.AI_API_KEY),
        model: process.env.AI_MODEL ?? "deepseek-v4.1-flash",
        baseUrl: process.env.AI_API_URL ?? "https://api.aivokey.dev/v1",
      },
      account: {
        email: resolved.user?.email ?? null,
        fullName:
          (resolved.user?.user_metadata?.full_name as string | undefined) ?? "",
        joinedAt: resolved.user?.created_at ?? null,
        lastSignIn: resolved.user?.last_sign_in_at ?? null,
      },
      storage: {
        supabaseReady: resolved.configured,
        supabaseUrl: supabaseProjectUrl(),
        active: !resolved.user
          ? "Lokal (JSONL)"
          : schema.checked && schema.missing.length > 0
            ? "Lokal (skema Supabase belum siap)"
            : "Supabase",
        schema,
      },
    },
    { headers: resolved.headers }
  )
}

export default function SettingsPage({ loaderData }: Route.ComponentProps) {
  const { config, snapshot, economy, ai, account, storage } = loaderData

  return (
    <div className="h-full overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-4 py-8 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Settings className="size-4" />
            <span className="text-xs tracking-wide">Pengaturan</span>
          </div>
          <h1 className="text-2xl font-medium tracking-tight">
            Konfigurasi runtime, bukan contoh.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Nilai di bawah dibaca dari konfigurasi server dan status sumber live
            saat halaman dimuat. Tidak ada opsi demo atau data contoh.
          </p>
        </header>

        {storage.schema.checked && storage.schema.missing.length > 0 ? (
          <div
            role="status"
            className="flex flex-col gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
          >
            <p className="font-medium">Skema Supabase belum lengkap</p>
            <p className="text-xs leading-relaxed">
              Tabel {storage.schema.missing.join(", ")} belum ada. Jalankan
              supabase/schema.sql di SQL Editor, lalu muat ulang halaman ini.
              Selama belum dibuat, audit dan umpan balik disimpan lokal.
            </p>
          </div>
        ) : null}

        <section className="flex flex-col gap-3 rounded-lg bg-white/[0.03] p-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-medium">Sinkronisasi</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Setiap sumber punya TTL sendiri. Dashboard memakai cache server
              agar tidak melebihi kuota API publik.
            </p>
          </div>
          <dl className="flex flex-col gap-2">
            {[
              {
                label: "Snapshot terakhir",
                value: formatWib(snapshot.generatedAt, { second: "2-digit" }),
              },
              { label: "Zona waktu", value: config.timezone },
              {
                label: "Sumber aktif",
                value: `${snapshot.summary.sourcesOnline}/${snapshot.summary.sourcesTotal}`,
              },
              {
                label: "Latensi median",
                value:
                  snapshot.summary.medianLatencyMs === null
                    ? "-"
                    : `${snapshot.summary.medianLatencyMs} ms`,
              },
              {
                label: "Sinyal di snapshot",
                value: String(snapshot.summary.signals),
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <dt className="text-muted-foreground">{item.label}</dt>
                <dd className="text-right font-medium tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="flex flex-col gap-3 rounded-lg bg-white/[0.03] p-4">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <Database className="size-3.5" />
              Sumber data
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Semua sumber publik tanpa kunci API. Klik nama sumber untuk
              membuka dokumentasinya.
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {snapshot.sources.map((source) => {
              const configSource = config.sources.find(
                (item) => item.id === source.id
              )
              return (
                <li
                  key={source.id}
                  className="flex flex-col gap-0.5 rounded-md bg-white/[0.03] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-w-0 items-center gap-1.5 text-sm font-medium hover:underline"
                    >
                      {source.ok ? (
                        <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="size-3.5 shrink-0 text-red-400" />
                      )}
                      <span className="truncate">{source.name}</span>
                    </a>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {source.ok
                        ? `${source.itemCount} item · ${source.latencyMs ?? "-"} ms`
                        : "gagal"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {source.note} · cache{" "}
                    {configSource?.ttlSeconds ?? source.ttlSeconds} dtk
                    {source.lastSuccessAt
                      ? ` · sukses ${formatWib(source.lastSuccessAt)}`
                      : ""}
                    {source.error ? ` · ${source.error}` : ""}
                  </p>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-3 rounded-lg bg-white/[0.03] p-4">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <Database className="size-3.5" />
              Sumber ekonomi
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Pipeline ekonomi terpisah dari peta, dengan cache sendiri.{" "}
              {economy.summary.quotes} kuotasi · {economy.macro.length}{" "}
              indikator makro · {economy.peers.length} negara pembanding ·{" "}
              {economy.summary.sourcesOnline}/{economy.summary.sourcesTotal}{" "}
              sumber online.
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {economy.sources.map((source) => (
              <li
                key={source.id}
                className="flex flex-col gap-0.5 rounded-md bg-white/[0.03] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 items-center gap-1.5 text-sm font-medium hover:underline"
                  >
                    {source.ok ? (
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="size-3.5 shrink-0 text-red-400" />
                    )}
                    <span className="truncate">{source.name}</span>
                  </a>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {source.ok
                      ? `${source.itemCount} item · ${source.latencyMs ?? "—"} ms`
                      : "gagal"}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {source.note} · cache {source.ttlSeconds} dtk
                  {source.lastSuccessAt
                    ? ` · sukses ${formatWib(source.lastSuccessAt)}`
                    : ""}
                  {source.error ? ` · ${source.error}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3 rounded-lg bg-white/[0.03] p-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-medium">Agent</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Model dibaca dari .env server. Kunci API tidak pernah dikirim ke
              browser.
            </p>
          </div>
          <dl className="flex flex-col gap-2">
            {[
              { label: "Provider", value: ai.baseUrl },
              { label: "Model", value: ai.model },
              {
                label: "Kunci API",
                value: ai.configured ? "Terkonfigurasi" : "Belum diatur",
              },
              {
                label: "Konteks",
                value: "Snapshot live + status sumber",
              },
              {
                label: "Persetujuan manusia",
                value: "Wajib untuk catatan audit",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <dt className="text-muted-foreground">{item.label}</dt>
                <dd className="max-w-[60%] truncate text-right font-medium">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="flex flex-col gap-3 rounded-lg bg-white/[0.03] p-4">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-3.5" />
              Akun
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Sesi dibaca dari cookie Supabase Auth di server. Tidak ada token
              yang disimpan di localStorage.
            </p>
          </div>
          <dl className="flex flex-col gap-2">
            {[
              { label: "Email", value: account.email ?? "Belum masuk" },
              {
                label: "Nama",
                value: account.fullName || "-",
              },
              {
                label: "Terdaftar",
                value: account.joinedAt
                  ? formatWib(account.joinedAt, { second: "2-digit" })
                  : "-",
              },
              {
                label: "Masuk terakhir",
                value: account.lastSignIn
                  ? formatWib(account.lastSignIn, { second: "2-digit" })
                  : "-",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <dt className="text-muted-foreground">{item.label}</dt>
                <dd className="max-w-[60%] truncate text-right font-medium">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          <Form method="post" action="/logout">
            <Button type="submit" size="sm" variant="outline">
              <LogOut className="size-3.5" />
              Keluar dari akun
            </Button>
          </Form>
        </section>

        <section className="flex flex-col gap-3 rounded-lg bg-white/[0.03] p-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-medium">Penyimpanan</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Audit dan umpan balik ditulis ke Supabase saat user login, dengan
              fallback JSONL lokal bila Supabase belum siap. Snapshot live tidak
              disimpan permanen; cache hanya di memori proses.
            </p>
          </div>
          <dl className="flex flex-col gap-2">
            {[
              {
                label: "Penyimpanan aktif",
                value: storage.active,
              },
              {
                label: "Supabase",
                value: storage.supabaseReady
                  ? (storage.supabaseUrl ?? "terkonfigurasi")
                  : "belum dikonfigurasi",
              },
              {
                label: "Tabel",
                value: !storage.schema.checked
                  ? "belum diperiksa"
                  : storage.schema.missing.length === 0
                    ? "lengkap"
                    : `belum dibuat: ${storage.schema.missing.join(", ")}`,
              },
              { label: "Retensi", value: "500 entri terakhir dibaca" },
              { label: "Snapshot live", value: "Cache memori sesuai TTL" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <dt className="text-muted-foreground">{item.label}</dt>
                <dd className="max-w-[60%] break-words text-right font-medium">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" render={<a href="/dashboard" />}>
            Kembali ke peta
          </Button>
          <Button
            size="sm"
            variant="ghost"
            render={<a href="/dashboard/audit" />}
          >
            Lihat jejak audit
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Halaman ini hanya menampilkan konfigurasi; pengubahan dilakukan lewat
          variabel lingkungan di server.
        </p>
      </div>
    </div>
  )
}
