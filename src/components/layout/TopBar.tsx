"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Sparkles,
  User,
  CheckCheck,
  Activity,
  Copy,
  Check,
} from "lucide-react";
import { INITIAL_NOTIFICATIONS } from "@/config/notifications";
import { ROLE_DEFINITIONS } from "@/config/users";
import type {
  NotificationItem,
  UserAvailability,
  WorkspaceUser,
} from "@/types";

interface TopBarProps {
  activeUser: WorkspaceUser;
  workspaceUsers: WorkspaceUser[];
  onSwitchUser: (userId: string) => void;
  userStatus: UserAvailability;
  onToggleUserStatus: () => void;
  animationsEnabled: boolean;
  onToggleAnimations: () => void;
  onOpenSettings: () => void;
  onOpenUsers: () => void;
  onLogout: () => void;
}

export function TopBar({
  activeUser,
  workspaceUsers,
  onSwitchUser,
  userStatus,
  onToggleUserStatus,
  animationsEnabled,
  onToggleAnimations,
  onOpenSettings,
  onOpenUsers,
  onLogout,
}: TopBarProps) {
  const [openMenu, setOpenMenu] = useState<"notifications" | "profile" | null>(
    null
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [copiedEmail, setCopiedEmail] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleMarkOneRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(activeUser.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard API unavailable in non-secure context
    }
  };

  return (
    <header className="relative z-40 flex h-16 w-full shrink-0 items-center justify-end px-5 sm:px-7">
      <div ref={containerRef} className="relative flex items-center gap-2.5">
        {/* Notification Icon Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) =>
                prev === "notifications" ? null : "notifications"
              )
            }
            aria-label="Notifications"
            aria-expanded={openMenu === "notifications"}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70 ${
              openMenu === "notifications"
                ? "border-[#bcff01]/50 bg-[#161e1d] text-[#eef2f0]"
                : "border-[#9bd9b2]/15 bg-[#111717]/90 text-[#c8d4cf] hover:border-[#9bd9b2]/30 hover:bg-[#171f1e] hover:text-white"
            } backdrop-blur-xl`}
          >
            <Bell className="h-[17px] w-[17px]" strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span
                className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#bcff01]"
                style={{ boxShadow: "0 0 8px rgba(188, 255, 1, 0.9)" }}
              />
            )}
          </button>

          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-2.5 w-80 sm:w-[340px] rounded-2xl border border-[#9bd9b2]/15 bg-[#111717]/95 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-[#9bd9b2]/10 px-1.5 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tracking-wide text-[#eef2f0]">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#bcff01]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#bcff01]">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#8b9892] transition-colors hover:text-[#bcff01]"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-2 flex max-h-72 flex-col gap-1.5 overflow-y-auto">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMarkOneRead(item.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition-colors ${
                      item.unread
                        ? "bg-[#2a4c3c]/35 hover:bg-[#2a4c3c]/55"
                        : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        item.unread ? "bg-[#bcff01]" : "bg-[#4d9472]/40"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-[#eef2f0]">
                          {item.title}
                        </p>
                        <span className="shrink-0 font-mono text-[10px] text-[#7c8a84]">
                          {item.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#96a49e]">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile Icon + Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "profile" ? null : "profile"))
            }
            aria-label="Account menu"
            aria-expanded={openMenu === "profile"}
            className={`flex h-10 items-center gap-2 rounded-full border pl-1.5 pr-2.5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70 ${
              openMenu === "profile"
                ? "border-[#bcff01]/50 bg-[#161e1d]"
                : "border-[#9bd9b2]/15 bg-[#111717]/90 hover:border-[#9bd9b2]/30 hover:bg-[#171f1e]"
            } backdrop-blur-xl`}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#bcff01]/65 bg-[#090e0d] text-[11px] font-semibold tracking-tight text-[#bcff01]">
              {activeUser.initials}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8b9892] transition-transform duration-150 ${
                openMenu === "profile" ? "rotate-180 text-[#eef2f0]" : ""
              }`}
            />
          </button>

          {openMenu === "profile" && (
            <div className="absolute right-0 mt-2.5 w-72 rounded-2xl border border-[#9bd9b2]/15 bg-[#111717]/95 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl">
              <div className="flex items-center gap-3 rounded-xl bg-[#18201f] px-3 py-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#bcff01]/65 bg-[#090e0d] text-xs font-semibold text-[#bcff01]">
                  {activeUser.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-[#eef2f0]">
                      {activeUser.name}
                    </p>
                    <span
                      className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${ROLE_DEFINITIONS[activeUser.role].badgeClasses}`}
                    >
                      {activeUser.role}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#8b9892]">
                    {activeUser.title}
                  </p>
                </div>
              </div>

              <div className="mt-1.5 flex flex-col gap-0.5 border-b border-[#9bd9b2]/10 pb-1.5">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#cdd7d3] transition-colors hover:bg-[#1a2221] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="h-3.5 w-3.5 text-[#8b9892]" />
                    <span className="truncate">{activeUser.email}</span>
                  </span>
                  {copiedEmail ? (
                    <Check className="h-3.5 w-3.5 text-[#bcff01]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#77857f]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onToggleUserStatus}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#cdd7d3] transition-colors hover:bg-[#1a2221] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Activity className="h-3.5 w-3.5 text-[#8b9892]" />
                    <span>Availability</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        userStatus === "Operational"
                          ? "bg-[#bcff01]"
                          : "bg-amber-400"
                      }`}
                    />
                    <span className="text-[#9eaba5]">{userStatus}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAnimations}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#cdd7d3] transition-colors hover:bg-[#1a2221] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#8b9892]" />
                    <span>Wave lines</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      animationsEnabled
                        ? "bg-[#bcff01]/15 text-[#bcff01]"
                        : "bg-white/[0.07] text-[#8b9892]"
                    }`}
                  >
                    {animationsEnabled ? "On" : "Paused"}
                  </span>
                </button>

                {activeUser.role === "Admin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenUsers();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#cdd7d3] transition-colors hover:bg-[#1a2221] hover:text-white"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#8b9892]" />
                    <span>Users &amp; roles</span>
                  </button>
                )}

                {activeUser.role === "Admin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenSettings();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#cdd7d3] transition-colors hover:bg-[#1a2221] hover:text-white"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#8b9892]" />
                    <span>Workspace &amp; access</span>
                  </button>
                )}
              </div>

              {/* Quick Switch Role Persona */}
              {workspaceUsers.length > 1 && (
                <div className="mt-1.5 border-b border-[#9bd9b2]/10 pb-1.5">
                  <p className="px-3 py-1 font-mono text-[10px] tracking-wider text-[#7c8c86] uppercase">
                    Switch Role Preview
                  </p>
                  <div className="flex max-h-36 flex-col gap-0.5 overflow-y-auto">
                    {workspaceUsers
                      .filter((u) => u.status === "Active")
                      .map((u) => {
                        const isCurrent = u.id === activeUser.id;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              onSwitchUser(u.id);
                              setOpenMenu(null);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[11.5px] transition-colors ${
                              isCurrent
                                ? "bg-[#2a4c3c]/55 font-medium text-[#bcff01]"
                                : "text-[#cdd7d3] hover:bg-[#1a2221]"
                            }`}
                          >
                            <span className="truncate">{u.name}</span>
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${ROLE_DEFINITIONS[u.role].badgeClasses}`}
                            >
                              {u.role}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
