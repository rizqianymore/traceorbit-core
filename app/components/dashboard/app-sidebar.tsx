import { useLocation } from "react-router"

import {
  ChevronsUpDown,
  ClipboardCheck,
  FileCheck2,
  GalleryVerticalEnd,
  LayoutDashboard,
  LineChart,
  LogOut,
  Settings,
} from "lucide-react"

import { Avatar, AvatarFallback } from "~/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar"

const groups = [
  {
    label: "Platform",
    items: [
      {
        id: "peta",
        label: "Peta jaringan",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        id: "ekonomi",
        label: "Ekonomi live",
        href: "/dashboard/ekonomi",
        icon: LineChart,
      },
      {
        id: "audit",
        label: "Jejak audit",
        href: "/dashboard/audit",
        icon: FileCheck2,
      },
      {
        id: "eval",
        label: "Evaluasi AI",
        href: "/dashboard/eval",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    label: "Akun",
    items: [
      {
        id: "pengaturan",
        label: "Pengaturan",
        href: "/dashboard/pengaturan",
        icon: Settings,
      },
    ],
  },
]

export function AppSidebar() {
  const { pathname } = useLocation()
  const active = pathname.endsWith("/audit")
    ? "audit"
    : pathname.endsWith("/ekonomi")
      ? "ekonomi"
      : pathname.endsWith("/pengaturan")
        ? "pengaturan"
        : "peta"

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="TraceOrbit">
              <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <GalleryVerticalEnd className="size-4" />
              </span>
              <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">TraceOrbit</span>
                <span className="truncate text-xs">Dashboard</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon

                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={active === item.id}
                        tooltip={item.label}
                        render={
                          <a href={item.href} />
                        }
                      >
                        <Icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  />
                }
              >
                <Avatar>
                  <AvatarFallback>RR</AvatarFallback>
                </Avatar>
                <span className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">Raka Rizqi</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Web developer
                  </span>
                </span>
                <ChevronsUpDown className="ml-auto" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuGroup>
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    Akun
                  </div>
                  <DropdownMenuItem render={<a href="/dashboard/pengaturan" />}>
                    <Settings />
                    Pengaturan
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  render={<a href="/login" />}
                >
                  <LogOut />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
