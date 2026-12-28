import { data } from "react-router"

import {
  checkAccountRateLimit,
  checkRateLimit,
  hasKnownClientAddress,
  readFormData,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"
import {
  createSupabaseServer,
  isSupabaseConfigured,
} from "~/lib/supabase.server"
import { verifyTurnstileToken } from "~/lib/turnstile.server"

export function authMessage(message: string) {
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

export function loaderMessage(errorParam: string | null) {
  if (!errorParam) return null
  if (errorParam === "supabase_not_configured") {
    return "Supabase belum dikonfigurasi di server. Isi SUPABASE_URL dan SUPABASE_ANON_KEY pada .env, lalu jalankan ulang server."
  }
  if (errorParam === "reset_session_missing") {
    return "Sesi reset kata sandi tidak valid atau sudah kedaluwarsa. Minta tautan baru."
  }
  return "Tautan autentikasi tidak valid atau sudah kedaluwarsa."
}

export async function prepareAuthRequest(request: Request) {
  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) {
    return {
      errorResponse: data(
        { error: "Permintaan lintas origin ditolak.", notice: null },
        { status: 403 }
      ),
    }
  }

  const parsed = await readFormData(request, 16_384)
  if (parsed.error) {
    const message =
      parsed.error.status === 413
        ? "Body permintaan terlalu besar."
        : "Body permintaan tidak dapat dibaca."
    return {
      errorResponse: data(
        { error: message, notice: null },
        { status: parsed.error.status }
      ),
    }
  }

  const form = parsed.data
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase()
  const password = String(form.get("password") ?? "")
  const fullName = String(form.get("name") ?? "")
    .trim()
    .slice(0, 120)

  if (!isSupabaseConfigured()) {
    return {
      errorResponse: data(
        {
          error:
            "Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di .env server.",
          notice: null,
        },
        { status: 500 }
      ),
    }
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      errorResponse: data(
        { error: "Format email tidak valid.", notice: null },
        { status: 400 }
      ),
    }
  }

  const turnstileToken = String(form.get("cf-turnstile-response") ?? "")
  const turnstileCheck = await verifyTurnstileToken(turnstileToken)
  if (!turnstileCheck.ok) {
    return {
      errorResponse: data(
        {
          error: turnstileCheck.error ?? "Verifikasi CAPTCHA gagal.",
          notice: null,
        },
        { status: 400 }
      ),
    }
  }

  const accountRate = checkAccountRateLimit(
    "login-account",
    email,
    8,
    5 * 60_000
  )
  if (!accountRate.allowed) {
    return {
      errorResponse: data(
        {
          error: `Terlalu banyak percobaan untuk akun ini. Coba lagi dalam ${accountRate.retryAfterSeconds} detik.`,
          notice: null,
        },
        { status: 429 }
      ),
    }
  }

  if (hasKnownClientAddress(request)) {
    const ipRate = checkRateLimit(request, null, "login", 15, 60_000)
    if (!ipRate.allowed) {
      return {
        errorResponse: data(
          {
            error: `Terlalu banyak percobaan. Coba lagi dalam ${ipRate.retryAfterSeconds} detik.`,
            notice: null,
          },
          { status: 429 }
        ),
      }
    }
  }

  const client = createSupabaseServer(request)
  if (!client) {
    return {
      errorResponse: data(
        { error: "Klien Supabase gagal dibuat.", notice: null },
        { status: 500 }
      ),
    }
  }

  return {
    form,
    email,
    password,
    fullName,
    client,
  }
}
