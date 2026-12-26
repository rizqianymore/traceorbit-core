import type { Route } from "./+types/logout"

import { redirect } from "react-router"

import { rejectCrossOrigin } from "~/lib/request-guard.server"
import { createSupabaseServer } from "~/lib/supabase.server"

export async function action({ request }: Route.ActionArgs) {
  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) return crossOrigin
  const client = createSupabaseServer(request)
  if (!client) {
    return redirect("/login")
  }
  await client.supabase.auth.signOut()
  return redirect("/login", { headers: client.headers })
}

export async function loader() {
  return redirect("/login")
}
