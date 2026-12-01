"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  SECTION_PATHS,
  getSectionFromPathname,
} from "@/config/navigation";
import { INITIAL_INBOX_THREADS } from "@/config/inbox";
import { useTimeGreeting } from "@/lib/greeting";
import type { NavSectionId, UserAvailability } from "@/types";
import { WaveBackground } from "@/components/effects/WaveBackground";
import { SidebarRail } from "@/components/layout/SidebarRail";
import { TopBar } from "@/components/layout/TopBar";
import { WorkspaceProvider } from "@/components/layout/WorkspaceContext";
import { SignedOutPage } from "@/components/pages/SignedOutPage";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeSection = getSectionFromPathname(pathname);

  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [userStatus, setUserStatus] = useState<UserAvailability>("Operational");
  const [isSignedOut, setIsSignedOut] = useState(false);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(
    () => INITIAL_INBOX_THREADS.filter((t) => t.unread).length
  );

  const greeting = useTimeGreeting();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/inbox", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { unreadCount?: number } | null) => {
        if (!cancelled && typeof data?.unreadCount === "number") {
          setInboxUnreadCount(data.unreadCount);
        }
      })
      .catch(() => {
        // Keep initial unread count fallback
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const navigateTo = (section: NavSectionId) => {
    const target = SECTION_PATHS[section] ?? "/";
    if (pathname !== target) {
      router.push(target);
    }
  };

  if (isSignedOut) {
    return (
      <SignedOutPage
        animationsEnabled={animationsEnabled}
        onSignIn={() => {
          setIsSignedOut(false);
          navigateTo("home");
        }}
      />
    );
  }

  return (
    <WorkspaceProvider
      value={{
        greeting,
        userStatus,
        inboxUnreadCount,
        setInboxUnreadCount,
        navigateTo,
      }}
    >
      <div className="relative flex h-screen w-full overflow-hidden bg-[#050908] text-[#eef2f0]">
        {/* Animated Wave Lines & Glows — rendered only on the Home landing page */}
        {activeSection === "home" && (
          <WaveBackground animationsEnabled={animationsEnabled} />
        )}

        {/* Floating Left Sidebar (hover to expand, hover off to close) */}
        <SidebarRail
          activeSection={activeSection}
          onSelectSection={navigateTo}
          isExpanded={sidebarExpanded}
          onHoverChange={setSidebarExpanded}
          inboxBadge={
            inboxUnreadCount > 0 ? String(inboxUnreadCount) : undefined
          }
          onLogout={() => setIsSignedOut(true)}
        />

        {/* Main Content Area */}
        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Profile & Notifications appear ONLY on the Home page */}
          {activeSection === "home" && (
            <TopBar
              userStatus={userStatus}
              onToggleUserStatus={() =>
                setUserStatus((prev) =>
                  prev === "Operational" ? "Away" : "Operational"
                )
              }
              animationsEnabled={animationsEnabled}
              onToggleAnimations={() => setAnimationsEnabled((prev) => !prev)}
              onOpenSettings={() => navigateTo("settings")}
              onLogout={() => setIsSignedOut(true)}
            />
          )}

          {activeSection === "dashboard" || activeSection === "meetings" ? (
            <main className="relative z-10 flex-1 overflow-y-auto pt-3.5 sm:pt-4">
              {children}
            </main>
          ) : activeSection === "inbox" ? (
            <main className="relative z-10 min-h-0 flex-1 overflow-hidden pt-2.5 sm:pt-3">
              {children}
            </main>
          ) : (
            <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-12">
              {children}
            </main>
          )}
        </div>
      </div>
    </WorkspaceProvider>
  );
}
