"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut } from "lucide-react";
import { Brand } from "@/components/brand";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { staffNav, managerNav, type NavItem } from "@/components/nav-config";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/database.types";

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" &&
            item.href !== "/admin" &&
            pathname.startsWith(item.href)) ||
          (item.href === "/admin" && pathname === "/admin");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary/12 text-primary"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
            )}
          >
            <Icon className="h-[1.15rem] w-[1.15rem]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarContent({
  profile,
  pathname,
  onNavigate,
  signOut,
}: {
  profile: Profile;
  pathname: string;
  onNavigate?: () => void;
  signOut: () => void;
}) {
  const isManager = profile.role === "manager";
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Brand onClick={onNavigate} />
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3">
        <div>
          <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Training
          </p>
          <NavLinks items={staffNav} pathname={pathname} onNavigate={onNavigate} />
        </div>
        {isManager && (
          <div>
            <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground/70">
              Management
            </p>
            <NavLinks
              items={managerNav}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          </div>
        )}
      </div>
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <Avatar name={profile.full_name} src={profile.avatar_url} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {profile.full_name ?? profile.email}
            </p>
            <Badge variant={isManager ? "gold" : "secondary"} className="mt-0.5">
              {isManager ? "Manager" : "Staff"}
            </Badge>
          </div>
          <button
            onClick={signOut}
            title="Sign out"
            className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  profile,
  signOutAction,
  children,
}: {
  profile: Profile;
  signOutAction: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden border-r border-border bg-card lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent
            profile={profile}
            pathname={pathname}
            signOut={signOutAction}
          />
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur lg:hidden">
          <Brand compact />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-2 hover:bg-secondary"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Desktop top strip with theme toggle */}
        <div className="hidden items-center justify-end border-b border-border bg-background/60 px-6 py-2 lg:flex">
          <ThemeToggle />
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-72 bg-card shadow-xl">
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-md p-2 hover:bg-secondary"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent
                profile={profile}
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
                signOut={signOutAction}
              />
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
