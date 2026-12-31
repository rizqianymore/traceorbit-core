import type { Route } from "./+types/api.admin.members"

import {
  issueMessage,
  memberRoleSchema,
  memberStatusSchema,
} from "~/lib/api-schemas"
import {
  checkRateLimitAsync,
  rateLimitResponse,
  readJsonBody,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"
import { invalidateRoleCache, resolveRole } from "~/lib/roles.server"
import {
  requireApiUser,
  resolveUser,
  withAuthHeaders,
} from "~/lib/supabase.server"

type MemberRow = {
  id: string
  email: string
  full_name: string | null
  role: string
  created_at: string
}

function isMissingFunction(message: string) {
  return /PGRST202|function.*not found|does not exist|42P01/i.test(message)
}

async function requireAdmin(resolved: Awaited<ReturnType<typeof resolveUser>>) {
  const role = await resolveRole(resolved)
  if (role === "admin") return null
  return withAuthHeaders(
    Response.json(
      { error: "Hanya admin yang dapat mengelola anggota." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    ),
    resolved.headers
  )
}

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "admin-members",
    30,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const denied = await requireAdmin(resolved)
  if (denied) return denied

  if (!resolved.supabase) {
    return withAuthHeaders(
      Response.json(
        { members: [], schemaReady: false, local: true },
        { headers: { "Cache-Control": "private, no-store" } }
      ),
      resolved.headers
    )
  }

  const { data, error } = await resolved.supabase.rpc("admin_list_members")

  if (error) {
    if (isMissingFunction(error.message)) {
      return withAuthHeaders(
        Response.json(
          { members: [], schemaReady: false, local: false },
          { headers: { "Cache-Control": "private, no-store" } }
        ),
        resolved.headers
      )
    }
    return withAuthHeaders(
      Response.json(
        { error: "Gagal memuat daftar anggota." },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  return withAuthHeaders(
    Response.json(
      { members: (data ?? []) as MemberRow[], schemaReady: true, local: false },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST" && request.method !== "PATCH") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: { "Cache-Control": "no-store" } }
    )
  }

  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) return withAuthHeaders(crossOrigin, resolved.headers)

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "admin-members-write",
    20,
    60_000
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const denied = await requireAdmin(resolved)
  if (denied) return denied

  if (!resolved.supabase) {
    return withAuthHeaders(
      Response.json(
        { error: "Supabase belum dikonfigurasi di server." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const parsed = await readJsonBody<unknown>(request, 4_096)
  if (parsed.error) {
    return withAuthHeaders(parsed.error, resolved.headers)
  }

  const rawBody = parsed.data as Record<string, unknown> | null
  if (rawBody && "status" in rawBody) {
    const validatedStatus = memberStatusSchema.safeParse(parsed.data)
    if (!validatedStatus.success) {
      return withAuthHeaders(
        Response.json(
          { ok: false, error: issueMessage(validatedStatus.error) },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        ),
        resolved.headers
      )
    }

    const { data: updated, error: statusError } = await resolved.supabase.rpc(
      "admin_set_member_status",
      {
        p_user_id: validatedStatus.data.userId,
        p_status: validatedStatus.data.status,
      }
    )

    if (statusError) {
      const message = statusError.message.toLowerCase()
      const missing = isMissingFunction(statusError.message)
      const status = missing
        ? 503
        : message.includes("cannot change own status")
          ? 400
          : message.includes("forbidden")
            ? 403
            : message.includes("member not found")
              ? 404
              : 500
      const responseMessage = missing
        ? "Fungsi approval belum ada. Jalankan migrasi 0007_approval.sql."
        : status === 400
          ? "Tidak bisa mengubah status akun sendiri."
          : status === 403
            ? "Hanya admin yang dapat mengubah status anggota."
            : status === 404
              ? "Anggota tidak ditemukan."
              : "Gagal memperbarui status anggota."

      return withAuthHeaders(
        Response.json(
          { ok: false, error: responseMessage },
          { status, headers: { "Cache-Control": "no-store" } }
        ),
        resolved.headers
      )
    }

    invalidateRoleCache(validatedStatus.data.userId)
    return withAuthHeaders(
      Response.json(
        { ok: true, member: updated },
        { headers: { "Cache-Control": "private, no-store" } }
      ),
      resolved.headers
    )
  }

  const validated = memberRoleSchema.safeParse(parsed.data)
  if (!validated.success) {
    return withAuthHeaders(
      Response.json(
        { error: issueMessage(validated.error) },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const { data, error } = await resolved.supabase.rpc("admin_set_member_role", {
    p_user_id: validated.data.userId,
    p_role: validated.data.role,
  })

  if (error) {
    const message = error.message.toLowerCase()
    const missing = isMissingFunction(error.message)
    const status = missing
      ? 503
      : message.includes("cannot change own role")
        ? 400
        : message.includes("forbidden")
          ? 403
          : message.includes("member not found")
            ? 404
            : 500
    const responseMessage = missing
      ? "Fungsi admin belum ada. Jalankan migrasi 0005_admin.sql."
      : status === 400
        ? "Tidak bisa mengubah role akun sendiri."
        : status === 403
          ? "Hanya admin yang dapat mengubah role."
          : status === 404
            ? "Anggota tidak ditemukan."
            : "Gagal mengubah role anggota."

    return withAuthHeaders(
      Response.json(
        { error: responseMessage },
        { status, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  invalidateRoleCache(validated.data.userId)
  return withAuthHeaders(
    Response.json(
      { member: data as MemberRow },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}
