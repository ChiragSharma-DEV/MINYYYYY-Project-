import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { SidebarInset, SidebarProvider } from "@Hackove/ui/components/ui/sidebar";

import { AppHeader } from "@/components/app-shell/app-header";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import { MobileAppNav } from "@/components/app-shell/mobile-nav";
import { ViewerProvider } from "@/components/viewer";
import { loadViewer } from "@/lib/server/viewer";

/**
 * The signed-in workspace: sidebar, header, command palette. Anonymous visitors
 * are sent to sign in and brought back afterwards. (Every API call these pages
 * make is authorized again on the server.)
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await loadViewer();
  if (!viewer) {
    const path = (await headers()).get("x-pathname") ?? "/dashboard";
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return (
    <ViewerProvider viewer={viewer}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SidebarProvider>
        <AppSidebar viewer={viewer} />
        <SidebarInset className="min-w-0">
          <AppHeader viewer={viewer} />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto flex w-full min-w-0 max-w-7xl flex-1 flex-col gap-8 p-4 pb-24 outline-none sm:p-6 md:pb-8 lg:p-8"
          >
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
      <MobileAppNav viewer={viewer} />
    </ViewerProvider>
  );
}
