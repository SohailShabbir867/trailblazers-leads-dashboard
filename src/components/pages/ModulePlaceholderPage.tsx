"use client";

import React from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import { REPORTING_SUBITEMS, SIDEBAR_ITEMS } from "@/config/navigation";
import { useWorkspace } from "@/components/layout/WorkspaceContext";
import type { NavSectionId } from "@/types";

interface ModulePlaceholderPageProps {
  section: NavSectionId;
}

export function ModulePlaceholderPage({ section }: ModulePlaceholderPageProps) {
  const { navigateTo } = useWorkspace();
  const meta =
    SIDEBAR_ITEMS.find((item) => item.id === section) ??
    REPORTING_SUBITEMS.find((item) => item.id === section);

  return (
    <div className="flex w-full max-w-lg flex-col items-center rounded-2xl border border-[#9bd9b2]/18 bg-[#111717]/90 p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl">
      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#bcff01]/35 bg-[#2a4c3c]/50 px-3 py-1 font-mono text-[11px] text-[#c1ed38]">
        <Sparkles className="h-3 w-3" />
        <span>
          {section === "settings" ? "System Setup" : meta?.phase ?? "Workspace"}
        </span>
      </div>
      <h2 className="text-xl font-bold tracking-tight text-white">
        {section === "settings" ? "Settings & Knowledge Sheet" : meta?.label}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#96a49e]">
        {section === "settings"
          ? "Configure AI knowledge sheet, mailbox daily limits, unsubscribe wording, and integration keys."
          : meta?.description}
      </p>
      <button
        type="button"
        onClick={() => navigateTo("home")}
        className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#9bd9b2]/20 bg-[#18201f] px-4 py-2 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45 hover:bg-[#2a4c3c]/45 hover:text-[#bcff01]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </button>
    </div>
  );
}
