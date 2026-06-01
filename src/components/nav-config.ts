import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  PenLine,
  Library,
  History,
  Users,
  BarChart3,
  FolderCog,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  managerOnly?: boolean;
};

export const staffNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/log/new", label: "Log Training", icon: PenLine },
  { href: "/resources", label: "Resource Library", icon: Library },
  { href: "/log", label: "My History", icon: History },
];

export const managerNav: NavItem[] = [
  { href: "/admin", label: "Team Overview", icon: Users, managerOnly: true },
  { href: "/admin/reports", label: "Compliance Reports", icon: BarChart3, managerOnly: true },
  { href: "/admin/resources", label: "Manage Resources", icon: FolderCog, managerOnly: true },
];
