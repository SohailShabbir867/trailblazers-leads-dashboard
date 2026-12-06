"use client";

import React, { useState } from "react";
import {
  TrendingUp,
  Settings,
  LogOut,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  PRIMARY_BEFORE_REPORTING,
  PRIMARY_AFTER_REPORTING,
  REPORTING_SUBITEMS,
} from "@/config/navigation";
import { canRoleAccessSection, ROLE_DEFINITIONS } from "@/config/users";
import type { NavItem, NavSectionId, UserRole } from "@/types";

interface SidebarRailProps {
  activeSection: NavSectionId;
  onSelectSection: (id: NavSectionId) => void;
  isExpanded: boolean;
  onHoverChange: (expanded: boolean) => void;
  inboxBadge?: string;
  tasksBadge?: string;
  activeRole: UserRole;
  onLogout: () => void;
}

export function SidebarRail({
  activeSection,
  onSelectSection,
  isExpanded,
  onHoverChange,
  inboxBadge,
  tasksBadge,
  activeRole,
  onLogout,
}: SidebarRailProps) {
  const [reportingOpen, setReportingOpen] = useState(false);

  const visibleBeforeReporting = PRIMARY_BEFORE_REPORTING.filter((item) =>
    canRoleAccessSection(activeRole, item.id)
  );
  const visibleAfterReporting = PRIMARY_AFTER_REPORTING.filter((item) =>
    canRoleAccessSection(activeRole, item.id)
  );
  const visibleReportingSubitems = REPORTING_SUBITEMS.filter((sub) =>
    canRoleAccessSection(activeRole, sub.id)
  );
  const canSeeSettings = canRoleAccessSection(activeRole, "settings");

  const isReportingChildActive = visibleReportingSubitems.some(
    (sub) => sub.id === activeSection
  );

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const badgeValue =
      item.id === "inbox"
        ? inboxBadge
        : item.id === "tasks"
          ? tasksBadge
          : item.badge;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectSection(item.id)}
        aria-label={item.label}
        aria-current={isActive ? "page" : undefined}
        className={`group relative flex h-8.5 w-full shrink-0 items-center justify-between rounded-xl px-[11px] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70 ${
          isActive
            ? "border border-[#bcff01]/45 bg-[#2a4c3c]/55 text-[#bcff01] shadow-[0_0_18px_rgba(188,255,1,0.18)]"
            : "border border-transparent text-[#85948e] hover:border-[#9bd9b2]/15 hover:bg-[#1a2221] hover:text-[#eef2f0]"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon className="h-[16px] w-[16px] shrink-0" strokeWidth={1.8} />
          <span
            className={`truncate text-[13px] font-medium transition-opacity duration-150 ${
              isExpanded ? "opacity-100" : "w-0 opacity-0"
            }`}
          >
            {item.label}
          </span>
        </span>

        {isExpanded && badgeValue && (
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
              isActive
                ? "bg-[#bcff01]/20 text-[#bcff01]"
                : "bg-[#1b2523] text-[#9bd9b2]"
            }`}
          >
            {badgeValue}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside
      aria-label="Primary navigation"
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      className="relative z-30 flex h-full shrink-0 p-2.5 sm:p-3"
    >
      <div
        className={`relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#9bd9b2]/12 bg-[#111717]/92 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-[width] duration-200 ease-out ${
          isExpanded ? "w-[224px]" : "w-[56px]"
        }`}
      >
        <div className="flex min-h-0 w-full flex-1 flex-col gap-3">
          {/* Brand Header */}
          <div className="flex shrink-0 items-center px-[11px]">
            <button
              type="button"
              onClick={() => onSelectSection("home")}
              title="Lead Desk — Home"
              className="group flex items-center gap-2.5 rounded-xl transition-transform duration-150 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70"
            >
              <span
                className="flex h-8 w-[32px] shrink-0 items-center justify-center text-[19px] font-black tracking-tighter text-[#bcff01]"
                style={{
                  textShadow: "0 0 18px rgba(188, 255, 1, 0.45)",
                }}
              >
                DS
              </span>
              {isExpanded && (
                <span className="flex flex-col text-left leading-none whitespace-nowrap">
                  <span className="text-[13.5px] font-semibold tracking-tight text-[#eef2f0]">
                    Lead Desk
                  </span>
                  <span className="mt-1 font-mono text-[10px] text-[#7c8c86]">
                    v2 workspace
                  </span>
                </span>
              )}
            </button>
          </div>

          {/* Primary Icon / Link List */}
          <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-2">
            {visibleBeforeReporting.map(renderNavButton)}

            {/* Reporting Collapsible Section (hidden when role has no reporting access) */}
            {visibleReportingSubitems.length > 0 && (
              <div className="w-full">
                <button
                  type="button"
                  onClick={() => setReportingOpen((prev) => !prev)}
                  aria-label="Reporting"
                  aria-expanded={reportingOpen}
                  className={`group relative flex h-8.5 w-full shrink-0 items-center justify-between rounded-xl px-[11px] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70 ${
                    isReportingChildActive || (isExpanded && reportingOpen)
                      ? "border border-[#bcff01]/45 bg-[#2a4c3c]/55 text-[#bcff01] shadow-[0_0_18px_rgba(188,255,1,0.16)]"
                      : "border border-transparent text-[#85948e] hover:border-[#9bd9b2]/15 hover:bg-[#1a2221] hover:text-[#eef2f0]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <TrendingUp
                      className="h-[16px] w-[16px] shrink-0"
                      strokeWidth={1.8}
                    />
                    <span
                      className={`truncate text-[13px] font-medium transition-opacity duration-150 ${
                        isExpanded ? "opacity-100" : "w-0 opacity-0"
                      }`}
                    >
                      Reporting
                    </span>
                  </span>

                  {isExpanded && (
                    <span className="text-current opacity-85">
                      {reportingOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" strokeWidth={2.2} />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} />
                      )}
                    </span>
                  )}
                </button>

                {isExpanded && reportingOpen && (
                  <div className="mt-1 ml-3 flex flex-col gap-0.5 border-l border-[#9bd9b2]/15 pl-2.5">
                    {visibleReportingSubitems.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = activeSection === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => onSelectSection(sub.id)}
                          aria-current={isSubActive ? "page" : undefined}
                          className={`flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                            isSubActive
                              ? "bg-[#bcff01]/12 text-[#bcff01]"
                              : "text-[#8e9d97] hover:bg-[#1a2221] hover:text-[#eef2f0]"
                          }`}
                        >
                          <SubIcon
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.8}
                          />
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {visibleAfterReporting.map(renderNavButton)}
          </nav>
        </div>

        {/* Bottom Role Pill, Settings & Logout */}
        <div className="flex shrink-0 flex-col gap-1 border-t border-[#9bd9b2]/10 px-2 pt-2.5">
          {isExpanded && (
            <div className="mb-1 flex items-center justify-between rounded-lg bg-[#161e1d]/90 px-2.5 py-1.5 text-[10.5px]">
              <span className="text-[#7c8c86]">Role</span>
              <span
                className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${ROLE_DEFINITIONS[activeRole].badgeClasses}`}
              >
                {activeRole}
              </span>
            </div>
          )}

          {canSeeSettings && (
            <button
              type="button"
              onClick={() => onSelectSection("settings")}
              aria-label="Settings"
              aria-current={activeSection === "settings" ? "page" : undefined}
              className={`group relative flex h-8.5 w-full items-center gap-2.5 rounded-xl px-[11px] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70 ${
                activeSection === "settings"
                  ? "border border-[#bcff01]/45 bg-[#2a4c3c]/55 text-[#bcff01] shadow-[0_0_18px_rgba(188,255,1,0.18)]"
                  : "border border-transparent text-[#85948e] hover:border-[#9bd9b2]/15 hover:bg-[#1a2221] hover:text-[#eef2f0]"
              }`}
            >
              <Settings
                className="h-[16px] w-[16px] shrink-0"
                strokeWidth={1.8}
              />
              <span
                className={`truncate text-[13px] font-medium transition-opacity duration-150 ${
                  isExpanded ? "opacity-100" : "w-0 opacity-0"
                }`}
              >
                Settings
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="group relative flex h-8.5 w-full items-center gap-2.5 rounded-xl border border-transparent px-[11px] text-[#85948e] transition-all duration-150 hover:border-rose-500/25 hover:bg-rose-500/10 hover:text-rose-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
          >
            <LogOut className="h-[16px] w-[16px] shrink-0" strokeWidth={1.8} />
            <span
              className={`truncate text-[13px] font-medium transition-opacity duration-150 ${
                isExpanded ? "opacity-100" : "w-0 opacity-0"
              }`}
            >
              Log out
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
