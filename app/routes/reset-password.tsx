import type { Route } from "./+types/reset-password"

import {
  data,
  Form,
  redirect,
  useActionData,
  useNavigation,
} from "react-router"

import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  checkRateLimit,
  readFormData,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"
import { isProductionMode, resolveUser } from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Reset kata sandi · TraceOrbit" },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  const { user, headers, configured, supabase } = await resolveUser(request)

  if (!configured && isProductionMode()) {
    throw redirect("/login?error=supabase_not_configured", { headers })
  }

  if (configured && !user) {
    throw redirect("/login?error=reset_session_missing", { headers })
  }

  if (!supabase) {
    return data({ configured, email: null }, { headers })
  }

  return data({ configured, email: user?.email ?? null }, { headers })
}

export async function action({ request }: Route.ActionArgs) {
  const resolved = await resolveUser(request)
  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) {
    return data(
      { error: "Permintaan lintas origin ditolak.", notice: null },
      { status: 403, headers: resolved.headers }
    )
  }

  const rate = checkRateLimit(
    request,
    resolved.user?.id ?? null,
    "reset-password",
    10,
    60_000
  )
  if (!rate.allowed) {
    return data(
      {
        error: `Terlalu banyak percobaan. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        notice: null,
      },
      { status: 429, headers: resolved.headers }
    )
  }

  if (!resolved.configured || !resolved.user || !resolved.supabase) {
    throw redirect("/login?error=reset_session_missing", {
      headers: resolved.headers,
    })
  }

  const parsed = await readFormData(request, 16_384)
  if (parsed.error) {
    const message =
      parsed.error.status === 413
        ? "Body permintaan terlalu besar."
        : "Body permintaan tidak dapat dibaca."
    return data(
      { error: message, notice: null },
      { status: parsed.error.status, headers: resolved.headers }
    )
  }
  const form = parsed.data
  const password = String(form.get("password") ?? "")
  const confirm = String(form.get("confirm") ?? "")

  if (password.length < 6) {
    return data(
      { error: "Kata sandi minimal 6 karakter.", notice: null },
      { status: 400, headers: resolved.headers }
    )
  }
  if (password !== confirm) {
    return data(
      { error: "Konfirmasi kata sandi tidak cocok.", notice: null },
      { status: 400, headers: resolved.headers }
    )
  }

  const { error } = await resolved.supabase.auth.updateUser({ password })
  if (error) {
    console.error("[auth] gagal reset kata sandi:", error.message)
    return data(
      { error: "Kata sandi gagal diperbarui. Coba lagi.", notice: null },
      { status: 400, headers: resolved.headers }
    )
  }

  return redirect("/dashboard", { headers: resolved.headers })
}

export default function ResetPassword({ loaderData }: Route.ComponentProps) {
  const { configured, email } = loaderData
  const result = useActionData<typeof action>()
  const navigation = useNavigation()
  const busy = navigation.state === "submitting"

  return (
    <main
      id="main"
      tabIndex={-1}
      className="flex min-h-svh items-center justify-center bg-background p-6 outline-none"
    >
      <div className="flex w-full max-w-sm flex-col gap-8">
        <a
          href="/"
          aria-label="TraceOrbit, beranda"
          className="text-xl font-medium tracking-tight text-foreground"
        >
          TraceOrbit
        </a>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-medium tracking-tight">
              Kata sandi baru
            </h1>
            <p className="text-sm text-muted-foreground">
              {email
                ? `Atur kata sandi baru untuk ${email}.`
                : "Atur kata sandi baru untuk akun Anda."}
            </p>
          </div>

          {!configured ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
              Supabase belum dikonfigurasi di server.
            </p>
          ) : null}

          <Form method="post" className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Kata sandi baru</span>
              <Input
                type="password"
                name="password"
                placeholder="Minimal 6 karakter"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Ulangi kata sandi</span>
              <Input
                type="password"
                name="confirm"
                placeholder="Ulangi kata sandi baru"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>

            {result?.error ? (
              <p role="alert" className="text-sm text-destructive">
                {result.error}
              </p>
            ) : null}

            <Button type="submit" className="mt-1 w-full" disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan kata sandi"}
            </Button>
          </Form>

          <p className="text-sm text-muted-foreground">
            <a
              href="/login"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Kembali ke halaman masuk
            </a>
          </p>
        </div>
      </div>
    </main>
  )
}
