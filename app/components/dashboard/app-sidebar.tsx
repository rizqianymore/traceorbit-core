import { useLocation, useSubmit } from "react-router"

import {
  ChevronsUpDown,
  ClipboardCheck,
  FileCheck2,
  GalleryVerticalEnd,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react"

import type { MemberRole } from "~/lib/roles.server"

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

type NavItem = {
  id: string
  label: string
  href: string
  icon: typeof LayoutDashboard
}

type NavGroup = { label: string; items: NavItem[] }

const platformGroup: NavGroup = {
  label: "Platform",
  items: [
    {
      id: "peta",
      label: "Peta jaringan",
      href: "/dashboard",
      icon: LayoutDashboard,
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
}

const accountGroup: NavGroup = {
  label: "Akun",
  items: [
    {
      id: "pengaturan",
      label: "Pengaturan",
      href: "/dashboard/pengaturan",
      icon: Settings,
    },
  ],
}

const adminGroup: NavGroup = {
  label: "Kontrol",
  items: [
    {
      id: "admin",
      label: "Admin panel",
      href: "/dashboard/admin",
      icon: ShieldCheck,
    },
    {
      id: "admin-anggota",
      label: "Anggota & role",
      href: "/dashboard/admin/anggota",
      icon: Users,
    },
  ],
}

function buildGroups(role: MemberRole, isAdminSection: boolean) {
  if (isAdminSection && role === "admin") {
    return [
      {
        label: "Admin",
        items: [
          {
            id: "admin",
            label: "Admin panel",
            href: "/dashboard/admin",
            icon: ShieldCheck,
          },
          {
            id: "admin-anggota",
            label: "Anggota & role",
            href: "/dashboard/admin/anggota",
            icon: Users,
          },
          {
            id: "peta",
            label: "Kembali ke dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
          },
        ],
      },
    ]
  }
  return [
    platformGroup,
    ...(role === "admin"
      ? [
          {
            label: "Kontrol",
            items: [
              {
                id: "admin",
                label: "Admin panel",
                href: "/dashboard/admin",
                icon: ShieldCheck,
              },
            ],
          },
        ]
      : []),
    accountGroup,
  ]
}

export type SidebarUser = {
  email: string
  fullName: string
} | null

function initials(name: string, email: string) {
  const source = name.trim() || email.trim()
  if (!source) return "TO"
  const parts = source.split(/[\s._@-]+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function AppSidebar({
  user,
  role,
}: {
  user: SidebarUser
  role: MemberRole
}) {
  const { pathname } = useLocation()
  const submit = useSubmit()
  const isAdminSection = pathname.startsWith("/dashboard/admin")
  const groups = buildGroups(role, isAdminSection)
  const active = pathname.startsWith("/dashboard/admin/anggota")
    ? "admin-anggota"
    : pathname.endsWith("/admin")
      ? "admin"
      : pathname.endsWith("/audit")
        ? "audit"
        : pathname.endsWith("/eval")
          ? "eval"
          : pathname.endsWith("/pengaturan")
            ? "pengaturan"
            : "peta"

  const email = user?.email ?? "Belum masuk"
  const name = user?.fullName || email.split("@")[0] || "Tamu"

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
                <span className="truncate text-xs">
                  {isAdminSection ? "Admin" : "Dashboard"}
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="p-2">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {groups.flatMap((group) =>
                group.items.map((item) => {
                  const Icon = item.icon

                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={active === item.id}
                        tooltip={item.label}
                        render={<a href={item.href} />}
                      >
                        <Icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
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
                  <AvatarFallback>{initials(name, email)}</AvatarFallback>
                </Avatar>
                <span className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {email}
                  </span>
                </span>
                <ChevronsUpDown className="ml-auto" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuGroup>
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    {email}
                  </div>
                  <DropdownMenuItem render={<a href="/dashboard/pengaturan" />}>
                    <Settings />
                    Pengaturan
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() =>
                    submit(null, { method: "post", action: "/logout" })
                  }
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
