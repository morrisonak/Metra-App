import type * as React from "react";
import {
  ClipboardListIcon,
  DatabaseIcon,
  LayoutDashboardIcon,
  ListIcon,
  MapIcon,
  SettingsIcon,
  GitCompareIcon,
  NotebookPenIcon,
} from "lucide-react";
import { NavMain } from "./nav-main";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";

const data = {
  user: {
    name: "Demo User",
    email: "demo@example.com",
    avatar: "/avatars/mp-avatar.png",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboardIcon,
    },
    {
      title: "Crossings",
      url: "/crossings",
      icon: ListIcon,
    },
    {
      title: "Field Collection",
      url: "/field-collection",

      icon: NotebookPenIcon,
    },
    {
      title: "Map View",
      url: "/map",
      icon: MapIcon,
    },
    {
      title: "Reports",
      url: "/reports",
      icon: ClipboardListIcon,
    },
  ],
  // Federal inventory tools are read-only.
  navSecondary: [
    { title: "FRA inventory", url: "/fra", icon: DatabaseIcon },
    { title: "Compare records", url: "/sync", icon: GitCompareIcon },
    { title: "Admin", url: "/admin/settings", icon: SettingsIcon },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="/">
                <img src="/crossing.svg" width="24" height="24" alt="" />
                <span className="text-base font-semibold">Crossing Ledger</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />

        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  );
}
