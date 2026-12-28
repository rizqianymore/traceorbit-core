import type { Route } from "./+types/login"

import {
  data,
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
} from "react-router"
import { useState } from "react"

import { AuthFeedback } from "~/components/auth/auth-feedback"
import { AuthShell } from "~/components/auth/auth-shell"
import { PasswordField } from "~/components/auth/password-field"
import { Turnstile } from "~/components/turnstile"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  authMessage,
  loaderMessage,
  prepareAuthRequest,
} from "~/lib/auth.server"
import { resolveUser } from "~/lib/supabase.server"
import { getTurnstileSiteKey } from "~/lib/turnstile.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Masuk | TraceOrbit" },
    { name: "description", content: "Masuk ke ruang kerja TraceOrbit." },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  const { user, headers, configured } = await resolveUser(request)

  if (user) {
    return redirect("/dashboard", { headers })
  }

  const url = new URL(request.url)
  return data(
    {
      configured,
      initialError: loaderMessage(url.searchParams.get("error")),
      turnstileSiteKey: getTurnstileSiteKey(),
    },
    { headers }
  )
}

export async function action({ request }: Route.ActionArgs) {
  const prepared = await prepareAuthRequest(request)
  if ("errorResponse" in prepared) return prepared.errorResponse

  const { form, email, password, client } = prepared
  const isForgot = form.get("mode") === "lupa"

  if (isForgot) {
    const redirectTo = new URL(
      "/auth/callback?next=/reset-password",
      request.url
    ).toString()
    const { error } = await client.supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    })
    if (error) {
      const text = error.message.toLowerCase()
      if (text.includes("rate limit") || text.includes("too many")) {
        return data(
          {
            error: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
            notice: null,
          },
          { status: 429, headers: client.headers }
        )
      }
      console.error("[auth] gagal mengirim reset kata sandi:", error.message)
    }
    return data(
      {
        error: null,
        notice:
          "Jika email terdaftar, tautan reset kata sandi sudah dikirim. Periksa kotak masuk.",
      },
      { headers: client.headers }
    )
  }

  if (!password) {
    return data(
      { error: "Email dan kata sandi wajib diisi.", notice: null },
      { status: 400 }
    )
  }

  const { data: signInData, error } =
    await client.supabase.auth.signInWithPassword({
      email,
      password,
    })

  if (error) {
    return data(
      { error: authMessage(error.message), notice: null },
      { status: 400, headers: client.headers }
    )
  }

  const userId = signInData.user?.id
  if (userId) {
    const { data: profile } = await client.supabase
      .from("profiles")
      .select("status")
      .eq("id", userId)
      .maybeSingle()

    const status = (profile as { status?: string } | null)?.status
    if (status === "pending") {
      await client.supabase.auth.signOut()
      return data(
        {
          error:
            "Akun Anda masih menunggu persetujuan admin. Silakan tunggu konfirmasi.",
          notice: null,
        },
        { status: 403, headers: client.headers }
      )
    }
    if (status === "rejected") {
      await client.supabase.auth.signOut()
      return data(
        {
          error:
            "Akun Anda ditolak oleh admin. Hubungi administrator untuk informasi lebih lanjut.",
          notice: null,
        },
        { status: 403, headers: client.headers }
      )
    }
  }

  return redirect("/dashboard", { headers: client.headers })
}

export default function Login({ loaderData }: Route.ComponentProps) {
  const { configured, initialError, turnstileSiteKey } = loaderData
  const result = useActionData<typeof action>()
  const navigation = useNavigation()
  const [isForgot, setIsForgot] = useState(false)

  const busy = navigation.state === "submitting"
  const errorMessage = result !== undefined ? result?.error : initialError

  return (
    <AuthShell
      title={isForgot ? "Reset kata sandi" : "Masuk"}
      description={
        isForgot
          ? "Masukkan email akun untuk menerima tautan reset."
          : "Gunakan akun tim Anda untuk membuka ruang kerja."
      }
      configured={configured}
      footer={
        isForgot ? (
          <p>
            Ingat kata sandi?{" "}
            <button
              type="button"
              onClick={() => setIsForgot(false)}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Masuk
            </button>
          </p>
        ) : (
          <>
            <p>
              Belum punya akun?{" "}
              <Link
                to="/register"
                className="font-medium text-foreground underline-offset-4 hover:underline"
              >
                Daftar
              </Link>
            </p>
            <button
              type="button"
              onClick={() => setIsForgot(true)}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Lupa kata sandi?
            </button>
          </>
        )
      }
    >
      <Form method="post" className="flex flex-col gap-4">
        <input type="hidden" name="mode" value={isForgot ? "lupa" : "masuk"} />

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Email</span>
          <Input
            type="email"
            name="email"
            placeholder="nama@perusahaan.com"
            autoComplete="email"
            required
          />
        </label>

        {!isForgot ? <PasswordField autoComplete="current-password" /> : null}

        <AuthFeedback error={errorMessage} notice={result?.notice} />

        {turnstileSiteKey ? (
          <div className="w-full py-1">
            <Turnstile siteKey={turnstileSiteKey} />
          </div>
        ) : null}

        <Button type="submit" className="w-full" disabled={busy}>
          {busy
            ? "Memproses…"
            : isForgot
              ? "Kirim tautan reset"
              : "Masuk"}
        </Button>
      </Form>
    </AuthShell>
  )
}
