import type { Route } from "./+types/api.cron.snapshot"

import { requireCronSecret } from "~/lib/cron.server"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { logError } from "~/lib/logger.server"
import { createSupabaseAdmin } from "~/lib/supabase-admin.server"

type SnapshotKind = "live" | "economy"

function isMissingTable(message: string) {
  return /PGRST205|could not find the table|does not exist|42P01/i.test(message)
}

async function runSnapshotJob(kind: SnapshotKind) {
  const admin = createSupabaseAdmin()
  if (!admin) {
    return {
      kind,
      ok: false,
      error:
        "SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY belum diatur di server.",
    }
  }

  let generatedAt = ""
  let payload: unknown = null

  if (kind === "economy") {
    const snapshot = await getEconomySnapshot()
    generatedAt = snapshot.generatedAt
    payload = snapshot
  } else {
    const snapshot = await getLiveSnapshot({ includeNews: true })
    generatedAt = snapshot.generatedAt
    payload = snapshot
  }

  const captured = new Date(generatedAt)
  const generatedIso = Number.isNaN(captured.getTime())
    ? new Date().toISOString()
    : captured.toISOString()

  const { error } = await admin.from("snapshots").insert({
    kind,
    generated_at: generatedIso,
    payload,
    captured_by: "cron",
  })

  if (error) {
    logError("cron_snapshot_insert_failed", new Error(error.message), { kind })
    return {
      kind,
      ok: false,
      error: isMissingTable(error.message)
        ? "Tabel snapshots belum ada. Jalankan migrasi 0003_snapshots.sql."
        : error.message,
    }
  }

  return { kind, ok: true, generatedAt: generatedIso }
}

export async function loader({ request }: Route.LoaderArgs) {
  return handleCron(request)
}

export async function action({ request }: Route.ActionArgs) {
  return handleCron(request)
}

async function handleCron(request: Request) {
  const denied = requireCronSecret(request)
  if (denied) return denied

  const url = new URL(request.url)
  const requested = url.searchParams.get("kind")
  const kinds: SnapshotKind[] =
    requested === "live" || requested === "economy"
      ? [requested]
      : ["live", "economy"]

  const results = []
  for (const kind of kinds) {
    try {
      results.push(await runSnapshotJob(kind))
    } catch (error) {
      logError("cron_snapshot_failed", error, { kind })
      results.push({
        kind,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  let cleanup: "ok" | "skipped" = "skipped"
  const admin = createSupabaseAdmin()
  if (admin) {
    const { error } = await admin.rpc("cleanup_expired_data")
    if (!error) cleanup = "ok"
    else if (!isMissingTable(error.message)) {
      logError("cron_cleanup_failed", new Error(error.message))
    }
  }

  const ok = results.every((result) => result.ok)
  return Response.json(
    { ok, cleanup, results, at: new Date().toISOString() },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  )
}
