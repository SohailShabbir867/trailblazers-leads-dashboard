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

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  tone: "green" | "amber" | "neutral";
}

interface TopBarProps {
  userStatus: "Operational" | "Away";
  onToggleUserStatus: () => void;
  animationsEnabled: boolean;
  onToggleAnimations: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Warm reply in Queue",
    detail: "Acme Dental replied via sales@devsohail.tech — tagged Interested.",
    time: "4m ago",
    unread: true,
    tone: "green",
  },
  {
    id: "n2",
    title: "AI draft ready for review",
    detail: "Pending draft generated for Alex Carter. Awaiting Send or Edit.",
    time: "12m ago",
    unread: true,
    tone: "green",
  },
  {
    id: "n3",
    title: "Mailbox warm-up healthy",
    detail: "sales@devsohail.tech & info@glome.tech — 0.9% bounce rate.",
    time: "1h ago",
    unread: false,
    tone: "neutral",
  },
];

export function TopBar({
  userStatus,
  onToggleUserStatus,
  animationsEnabled,
  onToggleAnimations,
  onOpenSettings,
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
      await navigator.clipboard.writeText("sohail@devsohail.tech");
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
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]/70 ${
              openMenu === "notifications"
                ? "border-[#46ec56]/45 bg-[#121a15] text-[#f3f7f4]"
                : "border-white/[0.08] bg-[#0e1411]/85 text-[#c6d0ca] hover:border-white/[0.16] hover:bg-[#131b17] hover:text-white"
            } backdrop-blur-md`}
          >
            <Bell className="h-[17px] w-[17px]" strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span
                className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#46ec56]"
                style={{ boxShadow: "0 0 8px rgba(70, 236, 86, 0.9)" }}
              />
            )}
          </button>

          {/* Notifications Dropdown */}
          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-2.5 w-80 sm:w-[340px] rounded-2xl border border-white/[0.09] bg-[#0d1310]/95 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl">
              <div className="flex items-center justify-between px-1.5 pb-2.5 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tracking-wide text-[#f3f7f4]">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#46ec56]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#46ec56]">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#8f9c95] transition-colors hover:text-[#46ec56]"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-2 flex flex-col gap-1.5 max-h-72 overflow-y-auto">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMarkOneRead(item.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition-colors ${
                      item.unread
                        ? "bg-[#46ec56]/[0.06] hover:bg-[#46ec56]/[0.1]"
                        : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        item.unread ? "bg-[#46ec56]" : "bg-white/20"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-[#eef3ef]">
                          {item.title}
                        </p>
                        <span className="shrink-0 font-mono text-[10px] text-[#7b8780]">
                          {item.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#95a29b]">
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
            className={`flex h-10 items-center gap-2 rounded-full border pl-1.5 pr-2.5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]/70 ${
              openMenu === "profile"
                ? "border-[#46ec56]/45 bg-[#121a15]"
                : "border-white/[0.08] bg-[#0e1411]/85 hover:border-white/[0.16] hover:bg-[#131b17]"
            } backdrop-blur-md`}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#46ec56]/55 bg-[#09120c] text-[11px] font-semibold tracking-tight text-[#46ec56]">
              SS
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8f9c95] transition-transform duration-150 ${
                openMenu === "profile" ? "rotate-180 text-[#e6ede8]" : ""
              }`}
            />
          </button>

          {/* Profile Dropdown */}
          {openMenu === "profile" && (
            <div className="absolute right-0 mt-2.5 w-68 rounded-2xl border border-white/[0.09] bg-[#0d1310]/95 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl">
              {/* Identity Header */}
              <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#46ec56]/60 bg-[#09120c] text-xs font-semibold text-[#46ec56]">
                  SS
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-[#f3f7f4]">
                      Sohail Shabbir
                    </p>
                  </div>
                  <p className="truncate text-[11px] text-[#8f9c95]">
                    Super Admin · devsohail.tech
                  </p>
                </div>
              </div>

              {/* Basic Quick Controls */}
              <div className="mt-1.5 flex flex-col gap-0.5 border-b border-white/[0.06] pb-1.5">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#cdd7d0] transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="h-3.5 w-3.5 text-[#8f9c95]" />
                    <span>sohail@devsohail.tech</span>
                  </span>
                  {copiedEmail ? (
                    <Check className="h-3.5 w-3.5 text-[#46ec56]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#77837c]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onToggleUserStatus}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#cdd7d0] transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Activity className="h-3.5 w-3.5 text-[#8f9c95]" />
                    <span>Availability</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        userStatus === "Operational"
                          ? "bg-[#46ec56]"
                          : "bg-amber-400"
                      }`}
                    />
                    <span className="text-[#9eaaa3]">{userStatus}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAnimations}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs text-[#cdd7d0] transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#8f9c95]" />
                    <span>Background lines</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      animationsEnabled
                        ? "bg-[#46ec56]/15 text-[#46ec56]"
                        : "bg-white/[0.07] text-[#8f9c95]"
                    }`}
                  >
                    {animationsEnabled ? "On" : "Paused"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenSettings();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#cdd7d0] transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#8f9c95]" />
                  <span>Workspace & access</span>
                </button>
              </div>

              {/* Log out */}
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
