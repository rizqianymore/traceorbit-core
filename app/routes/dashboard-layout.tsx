import type { Route } from "./+types/dashboard-layout"

import { Outlet } from "react-router"

import { AppSidebar } from "~/components/dashboard/app-sidebar"
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar"
import { TooltipProvider } from "~/components/ui/tooltip"

export default function DashboardLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={false}>
        <AppSidebar />

        <SidebarInset className="relative min-h-svh overflow-hidden">
          <Outlet />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
