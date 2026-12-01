"use client";

import React from "react";
import {
  Home,
  Mail,
  ListFilter,
  Users,
  Megaphone,
  Calendar,
  Tag,
  Server,
  TrendingUp,
  FileText,
  UserCog,
  Settings,
  LogOut,
} from "lucide-react";

export type NavSectionId =
  | "home"
  | "inbox"
  | "queue"
  | "leads"
  | "campaigns"
  | "meetings"
  | "tags"
  | "mailboxes"
  | "analytics"
  | "templates"
  | "users"
  | "settings";

export interface NavItem {
  id: NavSectionId;
  label: string;
  description: string;
  phase: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: string;
}

export const SIDEBAR_ITEMS: NavItem[] = [
  {
    id: "home",
    label: "Home",
    description: "Command overview and system health",
    phase: "Landing",
    icon: Home,
  },
  {
    id: "inbox",
    label: "Inbox",
    description: "Unified threads & AI draft replies",
    phase: "Phase 2",
    icon: Mail,
    badge: "24",
  },
  {
    id: "queue",
    label: "Queue",
    description: "High-priority warm replies",
    phase: "Phase 3",
    icon: ListFilter,
    badge: "4",
  },
  {
    id: "leads",
    label: "Leads",
    description: "Verified prospects & fit scores",
    phase: "Phase 1",
    icon: Users,
  },
  {
    id: "campaigns",
    label: "Campaigns",
    description: "Multi-step outreach sequences",
    phase: "Phase 2",
    icon: Megaphone,
  },
  {
    id: "meetings",
    label: "Meetings",
    description: "Cal.com bookings & calendar",
    phase: "Phase 4",
    icon: Calendar,
  },
  {
    id: "tags",
    label: "Tags",
    description: "Keyword & AI auto-tagging rules",
    phase: "Phase 3",
    icon: Tag,
  },
  {
    id: "mailboxes",
    label: "Mailboxes",
    description: "Warm-up, limits & domain DNS health",
    phase: "Phase 2",
    icon: Server,
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Sent volume, sentiment & bookings",
    phase: "Phase 4",
    icon: TrendingUp,
  },
  {
    id: "templates",
    label: "Templates",
    description: "Reusable outreach copy & snippets",
    phase: "Phase 2",
    icon: FileText,
  },
  {
    id: "users",
    label: "Users",
    description: "Roles, ownership & mailbox access",
    phase: "Phase 1",
    icon: UserCog,
  },
];

interface SidebarRailProps {
  activeSection: NavSectionId;
  onSelectSection: (id: NavSectionId) => void;
  onLogout: () => void;
}

export function SidebarRail({
  activeSection,
  onSelectSection,
  onLogout,
}: SidebarRailProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="relative z-30 flex h-full w-[60px] shrink-0 flex-col items-center justify-between border-r border-white/[0.06] bg-[#0b0f0d]/95 py-3.5 backdrop-blur-md"
    >
      {/* Top Brand Monogram */}
      <div className="flex flex-col items-center gap-4 w-full">
        <button
          type="button"
          onClick={() => onSelectSection("home")}
          title="Lead Desk — Home"
          className="group relative flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]/70"
        >
          <span
            className="text-[19px] font-black tracking-tighter text-[#46ec56]"
            style={{
              textShadow: "0 0 18px rgba(70, 236, 86, 0.55)",
            }}
          >
            DS
          </span>
        </button>

        {/* Primary Icon List */}
        <nav className="flex flex-col items-center gap-1.5 w-full px-2">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]/70 ${
                  isActive
                    ? "border border-[#46ec56]/40 bg-[#46ec56]/12 text-[#46ec56] shadow-[0_0_18px_rgba(70,236,86,0.18)]"
                    : "border border-transparent text-[#85918a] hover:border-white/[0.07] hover:bg-white/[0.04] hover:text-[#e6ede8]"
                }`}
              >
                <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />

                {/* Floating Tooltip */}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-[52px] z-50 flex items-center gap-2 rounded-lg border border-white/[0.09] bg-[#101613]/95 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[#eef3ef] opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="rounded-full bg-[#46ec56]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#46ec56]">
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings & Logout */}
      <div className="flex flex-col items-center gap-1.5 w-full px-2 pt-3 border-t border-white/[0.05]">
        <button
          type="button"
          onClick={() => onSelectSection("settings")}
          aria-label="Settings"
          aria-current={activeSection === "settings" ? "page" : undefined}
          className={`group relative flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]/70 ${
            activeSection === "settings"
              ? "border border-[#46ec56]/40 bg-[#46ec56]/12 text-[#46ec56] shadow-[0_0_18px_rgba(70,236,86,0.18)]"
              : "border border-transparent text-[#85918a] hover:border-white/[0.07] hover:bg-white/[0.04] hover:text-[#e6ede8]"
          }`}
        >
          <Settings className="h-[17px] w-[17px]" strokeWidth={1.8} />
          <span
            role="tooltip"
            className="pointer-events-none absolute left-[52px] z-50 rounded-lg border border-white/[0.09] bg-[#101613]/95 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[#eef3ef] opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
          >
            Settings
          </span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          aria-label="Log out"
          className="group relative flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-[#85918a] transition-all duration-150 hover:border-rose-500/25 hover:bg-rose-500/10 hover:text-rose-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
        >
          <LogOut className="h-[17px] w-[17px]" strokeWidth={1.8} />
          <span
            role="tooltip"
            className="pointer-events-none absolute left-[52px] z-50 rounded-lg border border-white/[0.09] bg-[#101613]/95 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-rose-300 opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
          >
            Log out
          </span>
        </button>
      </div>
    </aside>
  );
}
