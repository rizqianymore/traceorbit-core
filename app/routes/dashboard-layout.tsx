import type { Route } from "./+types/dashboard-layout"

import { Outlet } from "react-router"

import { AppSidebar } from "~/components/dashboard/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "~/components/ui/sidebar"
import { TooltipProvider } from "~/components/ui/tooltip"

export default function DashboardLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={false}>
        <AppSidebar />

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
