import type { Route } from "./+types/login"

import {
  data,
  Form,
  redirect,
  useActionData,
  useNavigation,
} from "react-router"

import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"

import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group"
import {
  checkAccountRateLimit,
  checkRateLimit,
  hasKnownClientAddress,
  readFormData,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"
import { Turnstile } from "~/components/turnstile"
import {
  getTurnstileSiteKey,
  verifyTurnstileToken,
} from "~/lib/turnstile.server"
import {
  createSupabaseServer,
  isSupabaseConfigured,
  resolveUser,
} from "~/lib/supabase.server"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Masuk | TraceOrbit" },
    {
      name: "description",
      content: "Masuk ke ruang kerja TraceOrbit.",
    },
    { name: "robots", content: "noindex" },
  ]
}

type Mode = "masuk" | "daftar" | "lupa"

function isMode(value: FormDataEntryValue | null): value is Mode {
  return value === "masuk" || value === "daftar" || value === "lupa"
}

function authMessage(message: string) {
  const text = message.toLowerCase()
  if (text.includes("invalid login credentials")) {
    return "Email atau kata sandi salah."
  }
  if (text.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk."
  }
  if (text.includes("user already registered")) {
    return "Email ini sudah terdaftar. Coba masuk."
  }
  if (text.includes("password should be at least")) {
    return "Kata sandi minimal 6 karakter."
  }
  if (text.includes("rate limit") || text.includes("too many")) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
  }
  if (text.includes("unable to validate email")) {
    return "Format email tidak valid."
  }
  return "Permintaan autentikasi gagal. Coba lagi."
}

function loaderMessage(errorParam: string | null) {
  if (!errorParam) return null
  if (errorParam === "supabase_not_configured") {
    return "Supabase belum dikonfigurasi di server. Isi SUPABASE_URL dan SUPABASE_ANON_KEY pada .env, lalu jalankan ulang server."
  }
  if (errorParam === "reset_session_missing") {
    return "Sesi reset kata sandi tidak valid atau sudah kedaluwarsa. Minta tautan baru."
  }
  return "Tautan autentikasi tidak valid atau sudah kedaluwarsa."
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
  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) {
    return data(
      { error: "Permintaan lintas origin ditolak.", notice: null },
      { status: 403 }
    )
  }

  const parsed = await readFormData(request, 16_384)
  if (parsed.error) {
    const message =
      parsed.error.status === 413
        ? "Body permintaan terlalu besar."
        : "Body permintaan tidak dapat dibaca."
    return data(
      { error: message, notice: null },
      { status: parsed.error.status }
    )
  }
  const form = parsed.data
  const mode: Mode = isMode(form.get("mode"))
    ? (form.get("mode") as Mode)
    : "masuk"
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase()
  const password = String(form.get("password") ?? "")
  const fullName = String(form.get("name") ?? "")
    .trim()
    .slice(0, 120)

  if (!isSupabaseConfigured()) {
    return data(
      {
        error:
          "Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di .env server.",
        notice: null,
      },
      { status: 500 }
    )
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return data(
      { error: "Format email tidak valid.", notice: null },
      { status: 400 }
    )
  }

  const turnstileToken = String(form.get("cf-turnstile-response") ?? "")
  const turnstileCheck = await verifyTurnstileToken(turnstileToken)
  if (!turnstileCheck.ok) {
    return data(
      {
        error: turnstileCheck.error ?? "Verifikasi CAPTCHA gagal.",
        notice: null,
      },
      { status: 400 }
    )
  }

  const accountRate = checkAccountRateLimit(
    "login-account",
    email,
    8,
    5 * 60_000
  )
  if (!accountRate.allowed) {
    return data(
      {
        error: `Terlalu banyak percobaan untuk akun ini. Coba lagi dalam ${accountRate.retryAfterSeconds} detik.`,
        notice: null,
      },
      { status: 429 }
    )
  }

  if (hasKnownClientAddress(request)) {
    const ipRate = checkRateLimit(request, null, "login", 15, 60_000)
    if (!ipRate.allowed) {
      return data(
        {
          error: `Terlalu banyak percobaan. Coba lagi dalam ${ipRate.retryAfterSeconds} detik.`,
          notice: null,
        },
        { status: 429 }
      )
    }
  }

  const client = createSupabaseServer(request)
  if (!client) {
    return data(
      { error: "Klien Supabase gagal dibuat.", notice: null },
      { status: 500 }
    )
  }

  if (mode === "lupa") {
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

  if (mode === "daftar") {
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
  const [mode, setMode] = useState<Mode>("masuk")
  const [showPassword, setShowPassword] = useState(false)

  const isRegister = mode === "daftar"
  const isForgot = mode === "lupa"
  const busy = navigation.state === "submitting"
  const errorMessage = result !== undefined ? result?.error : initialError

  return (
    <main
      id="main"
      tabIndex={-1}
      className="grid min-h-svh bg-background outline-none lg:grid-cols-2"
    >
      <div className="relative hidden overflow-hidden border-r bg-black lg:block">
        <img
          src="/audience/incident.webp"
          alt="Ruang kendali TraceOrbit"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40"
        />
        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <a
            href="/"
            aria-label="TraceOrbit, beranda"
            className="w-fit text-xl font-medium tracking-tight text-white"
          >
            TraceOrbit
          </a>
          <div className="max-w-md space-y-2">
            <p className="text-lg font-medium leading-snug text-white">
              Ruang kendali dari TraceOrbit untuk keputusan yang tidak bisa
              menunggu.
            </p>
            <p className="text-sm text-white/70">
              Agent mengumpulkan sinyal dan menyusun hipotesis; analis tetap
              memegang keputusan akhir.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 pt-8 pb-28 sm:p-8">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <a
            href="/"
            aria-label="TraceOrbit, beranda"
            className="w-fit text-xl font-medium tracking-tight text-foreground lg:hidden"
          >
            TraceOrbit
          </a>

          <div className="flex flex-col gap-5 rounded-md border bg-card/40 p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-medium tracking-tight">
              {isForgot
                ? "Reset kata sandi"
                : isRegister
                  ? "Buat akun"
                  : "Masuk"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isForgot
                ? "Masukkan email akun untuk menerima tautan reset."
                : isRegister
                  ? "Daftar untuk membuka ruang kerja TraceOrbit."
                  : "Gunakan akun tim Anda untuk membuka ruang kerja."}
            </p>
          </div>

          {!configured ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
              Supabase belum dikonfigurasi di server. Isi SUPABASE_URL dan
              SUPABASE_ANON_KEY pada .env, lalu jalankan ulang server.
            </p>
          ) : null}

          <Form method="post" className="flex flex-col gap-4">
            <input type="hidden" name="mode" value={mode} />

            {isRegister ? (
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium">Nama</span>
                <Input
                  type="text"
                  name="name"
                  placeholder="Nama lengkap"
                  autoComplete="name"
                />
              </label>
            ) : null}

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

            {!isForgot ? (
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium">Kata sandi</span>
                <InputGroup>
                  <InputGroupInput
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Kata sandi"
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    minLength={6}
                    required
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword
                          ? "Sembunyikan kata sandi"
                          : "Tampilkan kata sandi"
                      }
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </label>
            ) : null}

            {errorMessage ? (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage}
              </p>
            ) : null}
            {result?.notice ? (
              <p role="status" className="text-sm text-emerald-300">
                {result.notice}
              </p>
            ) : null}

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
                  : isRegister
                    ? "Daftar"
                    : "Masuk"}
            </Button>
          </Form>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
            {isForgot ? (
              <p>
                Ingat kata sandi?{" "}
                <button
                  type="button"
                  onClick={() => setMode("masuk")}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Masuk
                </button>
              </p>
            ) : isRegister ? (
              <p>
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => setMode("masuk")}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Masuk
                </button>
              </p>
            ) : (
              <>
                <p>
                  Belum punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("daftar")}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Daftar
                  </button>
                </p>
                <button
                  type="button"
                  onClick={() => setMode("lupa")}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Lupa kata sandi?
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      </div>
    </main>
  )
}
