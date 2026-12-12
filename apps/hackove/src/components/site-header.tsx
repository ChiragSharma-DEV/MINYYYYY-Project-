"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { LayoutDashboard, Menu } from "lucide-react";

import { Button } from "@Hackove/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@Hackove/ui/components/ui/sheet";
import { cn } from "@Hackove/ui/lib/utils";
import { ThemeToggle } from "@Hackove/ui/theme/theme-toggle";

import { CommandMenu } from "@/components/app-shell/command-menu";
import { Logo } from "@/components/brand";
import { UserMenu } from "@/components/user-menu";
import { useViewer } from "@/components/viewer";

const LINKS = [
  { href: "/events", label: "Events" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/docs", label: "Docs" },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const viewer = useViewer();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="bg-background/95 sticky top-0 z-40 border-b">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Primary">
          {LINKS.map((l) => {
            const active = isRouteActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "text-muted-foreground hover:text-foreground relative rounded-md px-3 py-2 transition-colors",
                  active && "text-foreground font-medium"
                )}
              >
                {l.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="bg-primary absolute right-3 bottom-0.5 left-3 h-0.5 rounded-full"
                  />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <CommandMenu viewer={viewer} compact />
          <ThemeToggle />
          {viewer ? (
            <>
              <Button
                size="sm"
                variant="outline"
                className="hidden sm:inline-flex"
                nativeButton={false}
                render={<Link href="/dashboard" />}
              >
                <LayoutDashboard /> Dashboard
              </Button>
              <UserMenu viewer={viewer} />
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button
                size="sm"
                variant="ghost"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Sign in
              </Button>
              <Button size="sm" nativeButton={false} render={<Link href="/signup" />}>
                Get started
              </Button>
            </div>
          )}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-10 md:hidden"
                  aria-label="Open menu"
                  aria-expanded={menuOpen}
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4" aria-label="Mobile">
                {LINKS.map((l) => {
                  const active = isRouteActive(pathname, l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "hover:bg-muted flex min-h-11 items-center rounded-md px-3 text-sm transition-colors",
                        active && "bg-muted text-foreground font-medium"
                      )}
                    >
                      {l.label}
                    </Link>
                  );
                })}
                <div className="mt-4 flex flex-col gap-2 border-t pt-4">
                  {viewer ? (
                    <>
                      <Button
                        className="min-h-11 w-full justify-start"
                        nativeButton={false}
                        render={<Link href="/dashboard" onClick={() => setMenuOpen(false)} />}
                      >
                        <LayoutDashboard /> Dashboard
                      </Button>
                      <Button
                        variant="outline"
                        className="min-h-11 w-full justify-start"
                        nativeButton={false}
                        render={<Link href="/projects" onClick={() => setMenuOpen(false)} />}
                      >
                        My projects
                      </Button>
                      <Button
                        variant="outline"
                        className="min-h-11 w-full justify-start"
                        nativeButton={false}
                        render={<Link href="/teams" onClick={() => setMenuOpen(false)} />}
                      >
                        My teams
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        className="min-h-11 w-full"
                        nativeButton={false}
                        render={<Link href="/signup" onClick={() => setMenuOpen(false)} />}
                      >
                        Get started
                      </Button>
                      <Button
                        variant="outline"
                        className="min-h-11 w-full"
                        nativeButton={false}
                        render={<Link href="/login" onClick={() => setMenuOpen(false)} />}
                      >
                        Sign in
                      </Button>
                    </>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
