"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { SYSTEM_NODES } from "@/config/navigation";
import { ROLE_DEFINITIONS } from "@/config/users";
import { useWorkspace } from "@/components/layout/WorkspaceContext";

interface HealthNode {
  name: string;
  status: string;
}

export function HomePageView() {
  const { greeting, userStatus, activeUser } = useWorkspace();
  const [showSystemDetails, setShowSystemDetails] = useState(false);
  const [nodes, setNodes] = useState<HealthNode[]>(SYSTEM_NODES);

  useEffect(() => {
    if (!showSystemDetails) return;
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { nodes?: HealthNode[] } | null) => {
        if (!cancelled && Array.isArray(data?.nodes)) {
          setNodes(data.nodes);
        }
      })
      .catch(() => {
        // Fallback to static nodes if unreachable
      });
    return () => {
      cancelled = true;
    };
  }, [showSystemDetails]);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center text-center">
      {/* Status Badge */}
      <div className="relative mb-6">
        <button
          type="button"
          onClick={() => setShowSystemDetails((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-full border border-[#9bd9b2]/22 bg-[#111717]/85 px-4 py-1.5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#d6e2dc] uppercase shadow-[0_0_24px_rgba(77,148,114,0.16)] backdrop-blur-md transition-colors hover:border-[#bcff01]/45 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/70"
        >
          <span
            className="h-2 w-2 rounded-full bg-[#bcff01]"
            style={{
              boxShadow: "0 0 10px rgba(188, 255, 1, 0.95)",
            }}
          />
          <span>ALL SYSTEMS OPERATIONAL</span>
        </button>

        {showSystemDetails && (
          <div className="absolute left-1/2 top-full z-30 mt-2.5 w-64 -translate-x-1/2 rounded-2xl border border-[#9bd9b2]/18 bg-[#111717]/95 p-3 text-left shadow-2xl backdrop-blur-xl">
            <p className="mb-2 px-1 font-mono text-[10px] tracking-wider text-[#7e8e88] uppercase">
              Infrastructure Status
            </p>
            <div className="flex flex-col gap-1.5">
              {nodes.map((node) => (
                <div
                  key={node.name}
                  className="flex items-center justify-between rounded-lg bg-[#18201f] px-2.5 py-1.5 text-xs"
                >
                  <span className="text-[#d6e2dc]">{node.name}</span>
                  <span className="flex items-center gap-1 font-mono text-[10px] text-[#c1ed38]">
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
      <h1 className="text-3xl font-bold tracking-[-0.025em] text-white sm:text-[44px] sm:leading-[1.15]">
        {greeting},{" "}
        <span
          className="text-[#bcff01]"
          style={{
            textShadow: "0 0 34px rgba(188, 255, 1, 0.24)",
          }}
        >
          {activeUser.name}.
        </span>
      </h1>

      {/* Subtitle */}
      <p className="mt-3 max-w-lg text-sm font-normal text-[#96a49e] sm:text-[15px]">
        Welcome to Lead Desk. Everything you need is in the sidebar.
      </p>

      {/* Profile Identity Card */}
      <div className="mt-8 inline-flex items-center gap-3.5 rounded-2xl border border-[#9bd9b2]/20 bg-[#111717]/88 px-4 py-3 shadow-[0_22px_55px_rgba(0,0,0,0.7),0_0_28px_rgba(77,148,114,0.12)] backdrop-blur-xl">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#bcff01]/70 bg-[#090e0d] text-xs font-bold tracking-tight text-[#bcff01]"
          style={{
            boxShadow: "0 0 18px rgba(188, 255, 1, 0.2)",
          }}
        >
          {activeUser.initials}
        </div>
        <div className="pr-3 text-left">
          <div className="flex items-center gap-2">
            <p className="text-[13.5px] font-semibold leading-tight text-[#eef2f0]">
              {activeUser.name}
            </p>
            <span
              className={`rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${ROLE_DEFINITIONS[activeUser.role].badgeClasses}`}
            >
              {activeUser.role}
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#8d9b95]">
            {activeUser.title}
          </p>
        </div>
        <span
          title={userStatus}
          className={`h-2 w-2 rounded-full ${
            userStatus === "Operational" ? "bg-[#bcff01]" : "bg-amber-400"
          }`}
          style={{
            boxShadow:
              userStatus === "Operational"
                ? "0 0 10px rgba(188, 255, 1, 0.9)"
                : "0 0 10px rgba(251, 191, 36, 0.8)",
          }}
        />
      </div>
    </div>
  );
}
