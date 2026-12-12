"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarDays,
  Compass,
  ExternalLink,
  FolderKanban,
  Home,
  LogIn,
  Search,
  Trophy,
  UserPlus,
  UsersRound,
} from "lucide-react";

import { Badge } from "@Hackove/ui/components/ui/badge";
import { Button } from "@Hackove/ui/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@Hackove/ui/components/ui/command";
import { Kbd } from "@Hackove/ui/components/ui/kbd";

import type { Viewer } from "@/components/viewer";
import { api } from "@/lib/api";

import { extraCommands, mainNav, manageNav } from "./nav";

interface EventRow {
  id: number;
  slug: string;
  name: string;
  createdBy: number | null;
}

function activeManageSlug(pathname: string): string | null {
  const m = pathname.match(/^\/manage\/([^/]+)/);
  return m?.[1] && m[1] !== "new" ? m[1] : null;
}

function activePublicEventSlug(pathname: string): string | null {
  const m = pathname.match(/^\/e\/([^/]+)/);
  return m?.[1] ?? null;
}

/** ⌘K / Ctrl+K: jump to any page, event section, or live event. */
export function CommandMenu({
  viewer,
  compact = false,
}: {
  viewer: Viewer | null;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const manageSlug = activeManageSlug(pathname);
  const eventSlug = activePublicEventSlug(pathname);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const { data } = useQuery({
    queryKey: ["events"],
    queryFn: () => api.get<{ events: EventRow[] }>("/api/events"),
    enabled: open,
  });

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className={
          compact
            ? "text-muted-foreground hidden w-44 justify-start gap-2 font-normal lg:flex"
            : "text-muted-foreground hidden w-64 justify-start gap-2 font-normal md:flex"
        }
        onClick={() => setOpen(true)}
      >
        <Search />
        <span>{compact ? "Search…" : "Search or jump to…"}</span>
        <Kbd className="ml-auto">⌘K</Kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={compact ? "lg:hidden" : "md:hidden"}
        aria-label="Search or jump to"
        onClick={() => setOpen(true)}
      >
        <Search />
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Command menu"
        description="Jump to a page, event console section, or live hackathon"
      >
        <Command>
          <CommandInput placeholder="Type a page, section, or event name…" />
          <CommandList>
            <CommandEmpty>Nothing matches.</CommandEmpty>

            {manageSlug && (
              <>
                <CommandGroup heading={`Event console · ${manageSlug}`}>
                  {manageNav(manageSlug).flatMap((g) =>
                    g.items.map((item) => (
                      <CommandItem
                        key={item.href}
                        value={`manage ${manageSlug} ${g.label} ${item.label}`}
                        onSelect={() => go(item.href)}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                        <span className="text-muted-foreground ml-auto text-xs">{g.label}</span>
                      </CommandItem>
                    ))
                  )}
                  <CommandItem
                    value={`manage ${manageSlug} view public page`}
                    onSelect={() => go(`/e/${manageSlug}`)}
                  >
                    <ExternalLink />
                    <span>View public event page</span>
                  </CommandItem>
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            {eventSlug && (
              <>
                <CommandGroup heading={`Event · ${eventSlug}`}>
                  <CommandItem
                    value={`event ${eventSlug} overview`}
                    onSelect={() => go(`/e/${eventSlug}`)}
                  >
                    <Compass /> Overview
                  </CommandItem>
                  <CommandItem
                    value={`event ${eventSlug} projects`}
                    onSelect={() => go(`/e/${eventSlug}/projects`)}
                  >
                    <FolderKanban /> Projects
                  </CommandItem>
                  <CommandItem
                    value={`event ${eventSlug} teams`}
                    onSelect={() => go(`/e/${eventSlug}/teams`)}
                  >
                    <UsersRound /> Teams
                  </CommandItem>
                  <CommandItem
                    value={`event ${eventSlug} leaderboard`}
                    onSelect={() => go(`/e/${eventSlug}/leaderboard`)}
                  >
                    <Trophy /> Leaderboard
                  </CommandItem>
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            {viewer ? (
              mainNav(viewer).map((g) => (
                <CommandGroup key={g.label} heading={g.label}>
                  {g.items.map((i) => (
                    <CommandItem
                      key={i.href}
                      value={`${g.label} ${i.label}`}
                      onSelect={() => go(i.href)}
                    >
                      <i.icon /> {i.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))
            ) : (
              <CommandGroup heading="Account">
                <CommandItem value="sign in login" onSelect={() => go("/login")}>
                  <LogIn /> Sign in
                </CommandItem>
                <CommandItem
                  value="create account sign up get started"
                  onSelect={() => go("/signup")}
                >
                  <UserPlus /> Create account
                </CommandItem>
              </CommandGroup>
            )}

            <CommandSeparator />

            {data?.events.length ? (
              <>
                <CommandGroup heading="Events">
                  {data.events.map((e) => {
                    const canManage =
                      viewer && (e.createdBy === viewer.userId || viewer.role === "admin");
                    return (
                      <CommandItem
                        key={e.id}
                        value={`event ${e.name} ${e.slug}`}
                        onSelect={() => go(canManage ? `/manage/${e.slug}` : `/e/${e.slug}`)}
                      >
                        <CalendarDays />
                        <span className="truncate">{e.name}</span>
                        {canManage && (
                          <Badge variant="secondary" className="ml-auto text-[10px]">
                            Manage
                          </Badge>
                        )}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                <CommandSeparator />
              </>
            ) : null}

            <CommandGroup heading="Explore & Docs">
              <CommandItem value="home landing public" onSelect={() => go("/")}>
                <Home /> Public home
              </CommandItem>
              <CommandItem value="browse events explore" onSelect={() => go("/events")}>
                <Compass /> Browse events
              </CommandItem>
              <CommandItem value="global leaderboard rankings" onSelect={() => go("/leaderboard")}>
                <Trophy /> Global leaderboard
              </CommandItem>
              <CommandItem value="documentation docs guide" onSelect={() => go("/docs")}>
                <BookOpen /> Documentation
              </CommandItem>
              {extraCommands.map((i) => (
                <CommandItem key={i.href} value={i.label} onSelect={() => go(i.href)}>
                  <i.icon /> {i.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
