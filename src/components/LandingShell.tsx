"use client";

import React, { useState, useSyncExternalStore } from "react";
import { ArrowLeft, CheckCircle2, Lock, Sparkles } from "lucide-react";
import { CircuitBackground } from "./CircuitBackground";
import { SIDEBAR_ITEMS, SidebarRail, NavSectionId } from "./SidebarRail";
import { TopBar } from "./TopBar";

const SYSTEM_NODES = [
  { name: "Oracle VPS & Docker", status: "Online" },
  { name: "PostgreSQL (RLS)", status: "Healthy" },
  { name: "Cloudflare Tunnel & Worker", status: "Active" },
  { name: "n8n Automation Workers", status: "Running" },
];

function getGreetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const emptySubscribe = () => () => {};
function getClientGreeting(): string {
  return getGreetingForHour(new Date().getHours());
}
function getServerGreeting(): string {
  return "Good afternoon";
}

export function LandingShell() {
  const [activeSection, setActiveSection] = useState<NavSectionId>("home");
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [userStatus, setUserStatus] = useState<"Operational" | "Away">(
    "Operational"
  );
  const [showSystemDetails, setShowSystemDetails] = useState(false);
  const [isSignedOut, setIsSignedOut] = useState(false);
  const greeting = useSyncExternalStore(
    emptySubscribe,
    getClientGreeting,
    getServerGreeting
  );

  const activeNavMeta = SIDEBAR_ITEMS.find(
    (item) => item.id === activeSection
  );

  if (isSignedOut) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#060907] px-6 text-[#f3f7f4]">
        <CircuitBackground animationsEnabled={animationsEnabled} />
        <div className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-white/[0.09] bg-[#0d1310]/90 p-8 text-center shadow-[0_28px_80px_rgba(0,0,0,0.85)] backdrop-blur-xl">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#46ec56]/40 bg-[#46ec56]/10 text-[#46ec56]">
            <Lock className="h-5 w-5" />
          </div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#46ec56] uppercase">
            Session Ended
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Signed out of Lead Desk
          </h1>
          <p className="mt-2 text-sm text-[#95a29b]">
            Your workspace is locked. Sign back in to continue managing leads,
            inboxes, and campaigns.
          </p>
          <button
            type="button"
            onClick={() => {
              setIsSignedOut(false);
              setActiveSection("home");
            }}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#46ec56] px-5 py-2.5 text-sm font-semibold text-[#051007] shadow-[0_0_24px_rgba(70,236,86,0.35)] transition-all hover:bg-[#5df26c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]"
          >
            Sign in as Sohail Shabbir
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-[#060907] text-[#f3f7f4]">
      {/* Left Slim Icon Sidebar */}
      <SidebarRail
        activeSection={activeSection}
        onSelectSection={(id) => {
          setActiveSection(id);
          setShowSystemDetails(false);
        }}
        onLogout={() => setIsSignedOut(true)}
      />

      {/* Main Canvas Area */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {/* Animated Circuit Lines & Ambient Glows */}
        <CircuitBackground animationsEnabled={animationsEnabled} />

        {/* Simplified Top Bar (Notification icon + Profile icon only) */}
        <TopBar
          userStatus={userStatus}
          onToggleUserStatus={() =>
            setUserStatus((prev) =>
              prev === "Operational" ? "Away" : "Operational"
            )
          }
          animationsEnabled={animationsEnabled}
          onToggleAnimations={() => setAnimationsEnabled((prev) => !prev)}
          onOpenSettings={() => setActiveSection("settings")}
          onLogout={() => setIsSignedOut(true)}
        />

        {/* Center Hero Content */}
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-12">
          {activeSection === "home" ? (
            <div className="flex w-full max-w-3xl flex-col items-center text-center">
              {/* Status Badge */}
              <div className="relative mb-6">
                <button
                  type="button"
                  onClick={() => setShowSystemDetails((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#101613]/85 px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#cdd7d0] uppercase backdrop-blur-md transition-colors hover:border-[#46ec56]/35 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46ec56]/70"
                >
                  <span
                    className="h-2 w-2 rounded-full bg-[#46ec56]"
                    style={{
                      boxShadow: "0 0 10px rgba(70, 236, 86, 0.95)",
                    }}
                  />
                  <span>ALL SYSTEMS OPERATIONAL</span>
                </button>

                {showSystemDetails && (
                  <div className="absolute left-1/2 top-full z-30 mt-2.5 w-64 -translate-x-1/2 rounded-2xl border border-white/[0.09] bg-[#0d1310]/95 p-3 text-left shadow-2xl backdrop-blur-xl">
                    <p className="mb-2 px-1 font-mono text-[10px] tracking-wider text-[#7e8b84] uppercase">
                      Infrastructure Status
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {SYSTEM_NODES.map((node) => (
                        <div
                          key={node.name}
                          className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs"
                        >
                          <span className="text-[#d6dfd9]">{node.name}</span>
                          <span className="flex items-center gap-1 font-mono text-[10px] text-[#46ec56]">
                            <CheckCircle2 className="h-3 w-3" />
                            {node.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Hero Greeting */}
              <h1 className="text-3xl font-bold tracking-[-0.025em] text-white sm:text-[42px] sm:leading-[1.15]">
                {greeting},{" "}
                <span
                  className="text-[#46ec56]"
                  style={{
                    textShadow: "0 0 32px rgba(70, 236, 86, 0.22)",
                  }}
                >
                  Sohail Shabbir.
                </span>
              </h1>

              {/* Subtitle */}
              <p className="mt-3 max-w-lg text-sm font-normal text-[#96a39c] sm:text-[15px]">
                Welcome to Lead Desk. Everything you need is in the sidebar.
              </p>

              {/* Profile Identity Card */}
              <div className="mt-8 inline-flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#0e1411]/90 px-4 py-3 shadow-[0_22px_55px_rgba(0,0,0,0.65)] backdrop-blur-xl">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#46ec56]/75 bg-[#08110b] text-xs font-bold tracking-tight text-[#46ec56]"
                  style={{
                    boxShadow: "0 0 18px rgba(70, 236, 86, 0.22)",
                  }}
                >
                  SS
                </div>
                <div className="pr-4 text-left">
                  <p className="text-[13.5px] font-semibold leading-tight text-[#f3f7f4]">
                    Sohail Shabbir
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#8d9a93]">
                    Developer &amp; Administrator
                  </p>
                </div>
                <span
                  title={userStatus}
                  className={`h-2 w-2 rounded-full ${
                    userStatus === "Operational"
                      ? "bg-[#46ec56]"
                      : "bg-amber-400"
                  }`}
                  style={{
                    boxShadow:
                      userStatus === "Operational"
                        ? "0 0 10px rgba(70, 236, 86, 0.9)"
                        : "0 0 10px rgba(251, 191, 36, 0.8)",
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="flex w-full max-w-lg flex-col items-center rounded-2xl border border-white/[0.08] bg-[#0e1411]/90 p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop-blur-xl">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#46ec56]/30 bg-[#46ec56]/10 px-3 py-1 font-mono text-[11px] text-[#46ec56]">
                <Sparkles className="h-3 w-3" />
                <span>
                  {activeSection === "settings"
                    ? "System Setup"
                    : activeNavMeta?.phase ?? "Workspace"}
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                {activeSection === "settings"
                  ? "Settings & Knowledge Sheet"
                  : activeNavMeta?.label}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#96a39c]">
                {activeSection === "settings"
                  ? "Configure AI knowledge sheet, mailbox daily limits, unsubscribe wording, and integration keys."
                  : activeNavMeta?.description}
              </p>
              <button
                type="button"
                onClick={() => setActiveSection("home")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#e6ede8] transition-colors hover:border-[#46ec56]/40 hover:bg-[#46ec56]/10 hover:text-[#46ec56]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
