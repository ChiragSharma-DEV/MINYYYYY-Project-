"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Compass, FolderKanban, Gauge, Gavel, LayoutDashboard, UsersRound } from "lucide-react";

import { cn } from "@Hackove/ui/lib/utils";

import type { Viewer } from "@/components/viewer";
import { hasAtLeast } from "@/lib/roles";

interface MobileNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

/**
 * Fixed bottom navigation bar on small screens inside the signed-in workspace,
 * giving one-tap access to core sections with >=44px touch targets.
 */
export function MobileAppNav({ viewer }: { viewer: Viewer }) {
  const pathname = usePathname();
  const isOrganizer = hasAtLeast(viewer.role, "organizer");
  const isJudge = viewer.judgeEvents > 0 || viewer.role === "judge";

  const items: MobileNavItem[] = [
    { href: "/dashboard", label: "Home", icon: LayoutDashboard, exact: true },
    { href: "/events", label: "Events", icon: Compass },
    { href: "/projects", label: "Projects", icon: FolderKanban },
    { href: "/teams", label: "Teams", icon: UsersRound },
    ...(isOrganizer
      ? [{ href: "/manage", label: "Manage", icon: Gauge }]
      : isJudge
        ? [{ href: "/judging", label: "Judge", icon: Gavel }]
        : []),
  ];

  return (
    <nav
      aria-label="Workspace mobile navigation"
      className="bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around px-1">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:text-foreground flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors",
                active && "text-primary"
              )}
            >
              <item.icon className={cn("size-4", active && "stroke-[2.25]")} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
