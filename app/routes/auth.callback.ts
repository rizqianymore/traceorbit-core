import type { Route } from "./+types/auth.callback"

import { redirect } from "react-router"

import { createSupabaseServer } from "~/lib/supabase.server"

const OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const

type OtpType = (typeof OTP_TYPES)[number]

function isOtpType(value: string | null): value is OtpType {
  return value !== null && (OTP_TYPES as readonly string[]).includes(value)
}

function safeNextPath(next: string | null, request: Request) {
  const fallback = "/dashboard"
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return fallback
  }
  try {
    const target = new URL(next, request.url)
    if (target.origin !== new URL(request.url).origin) return fallback
    return `${target.pathname}${target.search}${target.hash}`
  } catch {
    return fallback
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const tokenHash = url.searchParams.get("token_hash")
  const type = url.searchParams.get("type")
  const safeNext = safeNextPath(url.searchParams.get("next"), request)

  if (url.searchParams.get("error")) {
    return redirect("/login?error=auth_callback_failed")
  }

  const server = createSupabaseServer(request)
  if (!server) {
    return redirect("/login?error=supabase_not_configured")
  }

  if (code) {
    const { error } = await server.supabase.auth.exchangeCodeForSession(code)
    if (error) {
      return redirect("/login?error=auth_callback_failed", {
        headers: server.headers,
      })
    }
    return redirect(safeNext, { headers: server.headers })
  }

  if (tokenHash && isOtpType(type)) {
    const { error } = await server.supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    })
    if (error) {
      return redirect("/login?error=auth_callback_failed", {
        headers: server.headers,
      })
    }
    return redirect(safeNext, { headers: server.headers })
  }

  return redirect("/login?error=auth_callback_failed", {
    headers: server.headers,
  })
}
