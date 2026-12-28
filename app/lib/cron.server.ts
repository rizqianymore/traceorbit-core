import { timingSafeEqual } from "node:crypto"

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  try {
    return timingSafeEqual(Buffer.from(a), Buffer.from(b))
  } catch {
    return false
  }
}

export function readCronToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? ""
  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim()
  }
  return (request.headers.get("x-cron-secret") ?? "").trim()
}

/**
 * Job terjadwal tidak boleh bergantung pada sesi user, jadi dilindungi
 * shared secret. Tanpa CRON_SECRET endpoint bersikap fail-closed.
 */
export function requireCronSecret(request: Request): Response | null {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret || secret.length < 16) {
    return Response.json(
      {
        error:
          "CRON_SECRET belum diatur (minimal 16 karakter). Endpoint cron ditolak.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }

  const token = readCronToken(request)
  if (!token || !safeEqual(token, secret)) {
    return Response.json(
      { error: "Kredensial cron tidak valid." },
      {
        status: 401,
        headers: { "Cache-Control": "no-store", "WWW-Authenticate": "Bearer" },
      }
    )
  }
  return null
}
