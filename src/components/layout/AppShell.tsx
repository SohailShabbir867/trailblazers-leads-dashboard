"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Lock, ArrowRight, ShieldCheck } from "lucide-react";
import {
  SECTION_PATHS,
  getSectionFromPathname,
} from "@/config/navigation";
import { INITIAL_INBOX_THREADS } from "@/config/inbox";
import {
  INITIAL_TEAM_TASKS,
  INITIAL_USERS,
  ROLE_DEFINITIONS,
  canRoleAccessSection,
} from "@/config/users";
import { useTimeGreeting } from "@/lib/greeting";
import type { NavSectionId, UserAvailability, WorkspaceUser } from "@/types";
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
  const [workspaceUsers, setWorkspaceUsers] =
    useState<WorkspaceUser[]>(INITIAL_USERS);
  const [activeUser, setActiveUser] = useState<WorkspaceUser>(
    INITIAL_USERS[0]
  );
  const [openTasksCount, setOpenTasksCount] = useState(
    () => INITIAL_TEAM_TASKS.filter((t) => t.status !== "complete").length
  );

  const greeting = useTimeGreeting();

  const refreshWorkspaceUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        users?: WorkspaceUser[];
        activeUser?: WorkspaceUser;
        summary?: { openTasks?: number };
      };
      if (Array.isArray(data.users) && data.users.length > 0) {
        setWorkspaceUsers(data.users);
      }
      if (data.activeUser) {
        setActiveUser(data.activeUser);
      }
      if (typeof data.summary?.openTasks === "number") {
        setOpenTasksCount(data.summary.openTasks);
      }
    } catch {
      // Keep fallback user state
    }
  }, []);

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

    fetch("/api/users", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            users?: WorkspaceUser[];
            activeUser?: WorkspaceUser;
            summary?: { openTasks?: number };
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.users) && data.users.length > 0) {
            setWorkspaceUsers(data.users);
          }
          if (data.activeUser) {
            setActiveUser(data.activeUser);
          }
          if (typeof data.summary?.openTasks === "number") {
            setOpenTasksCount(data.summary.openTasks);
          }
        }
      )
      .catch(() => {
        // Keep fallback users state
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

  const switchActiveUser = async (userId: string) => {
    const targetUser = workspaceUsers.find((u) => u.id === userId);
    if (targetUser) {
      setActiveUser(targetUser);
      if (!canRoleAccessSection(targetUser.role, activeSection)) {
        router.push(SECTION_PATHS.inbox);
      }
    }
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setActive: true }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          users?: WorkspaceUser[];
          activeUser?: WorkspaceUser;
        };
        if (Array.isArray(data.users)) setWorkspaceUsers(data.users);
        if (data.activeUser) setActiveUser(data.activeUser);
      }
    } catch {
      // Optimistic switch already applied
    }
  };

  const isSectionAllowed = canRoleAccessSection(activeUser.role, activeSection);
  const firstAdmin =
    workspaceUsers.find((u) => u.role === "Admin" && u.status === "Active") ??
    workspaceUsers[0];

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
        activeUser,
        workspaceUsers,
        switchActiveUser,
        refreshWorkspaceUsers,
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
          tasksBadge={
            openTasksCount > 0 ? String(openTasksCount) : undefined
          }
          activeRole={activeUser.role}
          onLogout={() => setIsSignedOut(true)}
        />

        {/* Main Content Area */}
        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Profile & Notifications appear ONLY on the Home page */}
          {activeSection === "home" && (
            <TopBar
              activeUser={activeUser}
              workspaceUsers={workspaceUsers}
              onSwitchUser={switchActiveUser}
              userStatus={userStatus}
              onToggleUserStatus={() =>
                setUserStatus((prev) =>
                  prev === "Operational" ? "Away" : "Operational"
                )
              }
              animationsEnabled={animationsEnabled}
              onToggleAnimations={() => setAnimationsEnabled((prev) => !prev)}
              onOpenSettings={() => navigateTo("settings")}
              onOpenUsers={() => navigateTo("users")}
              onLogout={() => setIsSignedOut(true)}
            />
          )}

          {!isSectionAllowed ? (
            <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-12">
              <div className="flex w-full max-w-md flex-col items-center rounded-2xl border border-amber-400/25 bg-[#111717]/95 p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/35 bg-[#2a2112] text-[#fbbf24]">
                  <Lock className="h-5 w-5" />
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold ${ROLE_DEFINITIONS[activeUser.role].badgeClasses}`}
                >
                  Active Role: {activeUser.role} ({activeUser.name})
                </span>
                <h2 className="mt-3 text-lg font-bold text-white">
                  Section Restricted
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#96a49e]">
                  {ROLE_DEFINITIONS[activeUser.role].tagline} This section
                  requires elevated workspace access.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo("inbox")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01]"
                  >
                    <span>Go to Inbox</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {firstAdmin && firstAdmin.id !== activeUser.id && (
                    <button
                      type="button"
                      onClick={() => switchActiveUser(firstAdmin.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#bcff01]/35 bg-[#1a2e1f] px-3.5 py-2 text-xs font-medium text-[#bcff01] hover:bg-[#2a4c3c]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Switch to Admin ({firstAdmin.name})</span>
                    </button>
                  )}
                </div>
              </div>
            </main>
          ) : activeSection === "dashboard" ||
            activeSection === "meetings" ||
            activeSection === "users" ||
            activeSection === "tasks" ||
            activeSection === "leads" ||
            activeSection === "mailboxes" ? (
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
