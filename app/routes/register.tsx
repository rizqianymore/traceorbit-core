import type { Route } from "./+types/register"

import {
  data,
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
} from "react-router"

import { AuthFeedback } from "~/components/auth/auth-feedback"
import { AuthShell } from "~/components/auth/auth-shell"
import { PasswordField } from "~/components/auth/password-field"
import { Turnstile } from "~/components/turnstile"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { authMessage, prepareAuthRequest } from "~/lib/auth.server"
import { resolveUser } from "~/lib/supabase.server"
import { getTurnstileSiteKey } from "~/lib/turnstile.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Daftar | TraceOrbit" },
    { name: "description", content: "Buat akun ruang kerja TraceOrbit." },
    { name: "robots", content: "noindex" },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  const { user, headers, configured } = await resolveUser(request)

  if (user) {
    return redirect("/dashboard", { headers })
  }

  return data(
    {
      configured,
      turnstileSiteKey: getTurnstileSiteKey(),
    },
    { headers }
  )
}

export async function action({ request }: Route.ActionArgs) {
  const prepared = await prepareAuthRequest(request)
  if ("errorResponse" in prepared) return prepared.errorResponse

  const { email, password, fullName, client } = prepared

  if (password.length < 6) {
    return data(
      { error: "Kata sandi minimal 6 karakter.", notice: null },
      { status: 400, headers: client.headers }
    )
  }

  const emailRedirectTo = new URL(
    "/auth/callback?next=/login",
    request.url
  ).toString()

  const { error } = await client.supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: { full_name: fullName || email.split("@")[0] },
    },
  })

  if (error) {
    return data(
      { error: authMessage(error.message), notice: null },
      { status: 400, headers: client.headers }
    )
  }

  return data(
    {
      error: null,
      notice:
        "Pendaftaran berhasil. Verifikasi email Anda melalui tautan yang dikirim, lalu tunggu persetujuan admin sebelum masuk.",
    },
    { headers: client.headers }
  )
}

export default function Register({ loaderData }: Route.ComponentProps) {
  const { configured, turnstileSiteKey } = loaderData
  const result = useActionData<typeof action>()
  const navigation = useNavigation()
  const busy = navigation.state === "submitting"

  return (
    <AuthShell
      title="Buat akun"
      description="Daftar untuk membuka ruang kerja TraceOrbit."
      configured={configured}
      footer={
        <p>
          Sudah punya akun?{" "}
          <Link
            to="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Masuk
          </Link>
        </p>
      }
    >
      <Form method="post" className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Nama</span>
          <Input
            type="text"
            name="name"
            placeholder="Nama lengkap"
            autoComplete="name"
          />
        </label>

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

        <PasswordField autoComplete="new-password" />

        <AuthFeedback error={result?.error} notice={result?.notice} />

        {turnstileSiteKey ? (
          <div className="w-full py-1">
            <Turnstile siteKey={turnstileSiteKey} />
          </div>
        ) : null}

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Memproses…" : "Daftar"}
        </Button>
      </Form>
    </AuthShell>
  )
}
