import type { Route } from "./+types/dashboard-layout"

import { data, Outlet, redirect } from "react-router"

import { AppSidebar } from "~/components/dashboard/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "~/components/ui/sidebar"
import { TooltipProvider } from "~/components/ui/tooltip"
import { isProductionMode, resolveUser } from "~/lib/supabase.server"
import { resolveRole } from "~/lib/roles.server"

export async function loader({ request }: Route.LoaderArgs) {
  const resolved = await resolveUser(request)
  const { user, headers, configured } = resolved

  if (!configured) {
    if (isProductionMode()) {
      throw redirect("/login?error=supabase_not_configured", { headers })
    }
    return data({ user: null, configured, role: "admin" as const }, { headers })
  }

  if (!user) {
    throw redirect("/login", { headers })
  }

  const role = await resolveRole(resolved)

  return data(
    {
      configured,
      role,
      user: {
        email: user.email ?? "",
        fullName:
          (user.user_metadata?.full_name as string | undefined) ??
          (user.user_metadata?.name as string | undefined) ??
          "",
      },
    },
    { headers }
  )
}

export default function DashboardLayout({ loaderData }: Route.ComponentProps) {
  const { user, role } = loaderData

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={false}>
        <AppSidebar user={user} role={role} />

        <SidebarInset className="relative flex h-svh min-w-0 flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border bg-background px-2 md:hidden">
            <SidebarTrigger aria-label="Buka navigasi" />
            <span className="text-sm font-medium">TraceOrbit</span>
          </header>
          <div className="min-h-0 flex-1">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
