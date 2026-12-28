export function getTurnstileSiteKey(): string {
  return (
    process.env.VITE_TURNSTILE_SITE_KEY ||
    process.env.TURNSTILE_SITE_KEY ||
    ""
  ).trim()
}

export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim())
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) {
    return { ok: true }
  }
  if (!token || token.length > 2048) {
    return { ok: false, error: "Verifikasi CAPTCHA wajib diselesaikan." }
  }

  try {
    const body = new URLSearchParams({ secret, response: token })
    if (remoteIp) body.set("remoteip", remoteIp)

    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(10_000),
        body,
      }
    )

    if (!response.ok) {
      return { ok: false, error: "Layanan verifikasi CAPTCHA sedang bermasalah." }
    }

    const result = (await response.json()) as { success?: boolean }
    if (!result.success) {
      return { ok: false, error: "Verifikasi CAPTCHA gagal. Muat ulang dan coba lagi." }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: "Tidak bisa menghubungi layanan CAPTCHA." }
  }
}
