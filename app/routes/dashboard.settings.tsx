import type { Route } from "./+types/dashboard.settings"

import { data, Form, redirect } from "react-router"
import { CheckCircle2, LogOut, XCircle } from "lucide-react"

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

function SettingRow({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-0.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-all font-medium sm:max-w-[60%] sm:truncate sm:text-right">
        {value}
      </dd>
    </div>
  )
}

export default function SettingsPage({ loaderData }: Route.ComponentProps) {
  const { config, snapshot, economy, ai, account, storage } = loaderData

  return (
    <div className="h-full overflow-y-auto bg-[#121212]">
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-4 py-8 sm:px-8">
        <header className="flex flex-col gap-1 border-b pb-4">
          <h1 className="text-2xl font-medium tracking-tight">Pengaturan</h1>
          <p className="text-sm text-muted-foreground">
            Kelola akun, penyimpanan, model AI, dan status sumber data.
          </p>
        </header>

        {storage.schema.checked && storage.schema.missing.length > 0 ? (
          <div
            role="status"
            className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
          >
            Skema Supabase belum lengkap: {storage.schema.missing.join(", ")}.
          </div>
        ) : null}

        <section className="rounded-md border">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-medium">Akun</h2>
            <p className="text-xs text-muted-foreground">
              Informasi sesi yang sedang aktif.
            </p>
          </div>
          <dl className="divide-y px-4">
            <SettingRow label="Nama" value={account.fullName || "-"} />
            <SettingRow
              label="Email"
              value={account.email ?? "Belum masuk"}
            />
            <SettingRow
              label="Terdaftar"
              value={
                account.joinedAt
                  ? formatWib(account.joinedAt, { second: "2-digit" })
                  : "-"
              }
            />
            <SettingRow
              label="Masuk terakhir"
              value={
                account.lastSignIn
                  ? formatWib(account.lastSignIn, { second: "2-digit" })
                  : "-"
              }
            />
          </dl>
          <div className="border-t px-4 py-3">
            <Form method="post" action="/logout">
              <Button type="submit" size="sm" variant="outline">
                <LogOut className="size-3.5" />
                Keluar
              </Button>
            </Form>
          </div>
        </section>

        <section className="rounded-md border">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-medium">Penyimpanan &amp; AI</h2>
            <p className="text-xs text-muted-foreground">
              Konfigurasi server (read-only).
            </p>
          </div>
          <dl className="divide-y px-4">
            <SettingRow label="Penyimpanan aktif" value={storage.active} />
            <SettingRow
              label="Supabase URL"
              value={storage.supabaseUrl ?? "Belum diatur"}
            />
            <SettingRow
              label="Status tabel"
              value={
                !storage.schema.checked
                  ? "Belum diperiksa"
                  : storage.schema.missing.length === 0
                    ? "Lengkap"
                    : `Kurang: ${storage.schema.missing.join(", ")}`
              }
            />
            <SettingRow label="Provider AI" value={ai.baseUrl} />
            <SettingRow label="Model AI" value={ai.model} />
            <SettingRow
              label="API key AI"
              value={ai.configured ? "Terkonfigurasi" : "Belum diatur"}
            />
          </dl>
        </section>

        <section className="rounded-md border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <div>
              <h2 className="text-sm font-medium">Sumber data</h2>
              <p className="text-xs text-muted-foreground">
                Live: {snapshot.summary.sourcesOnline}/
                {snapshot.summary.sourcesTotal} online · Ekonomi:{" "}
                {economy.summary.sourcesOnline}/{economy.summary.sourcesTotal}{" "}
                online · {config.timezone}
              </p>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatWib(snapshot.generatedAt, { second: "2-digit" })}
            </span>
          </div>
          <ul className="divide-y">
            {[...snapshot.sources, ...economy.sources].map((source) => (
              <li
                key={source.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
              >
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-w-0 items-center gap-2 hover:underline"
                >
                  {source.ok ? (
                    <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="size-3.5 shrink-0 text-red-400" />
                  )}
                  <span className="truncate">{source.name}</span>
                </a>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {source.ok ? `${source.latencyMs ?? "-"} ms` : "gagal"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
