"use client";

import React, { useEffect, useState } from "react";
import {
  Briefcase,
  Calendar,
  ChevronDown,
  ArrowRight,
  Megaphone,
  CheckSquare,
  Square,
  CheckCircle2,
  Clock,
  Activity,
  ShieldCheck,
} from "lucide-react";
import {
  CAMPAIGN_FILTERS,
  CAMPAIGN_ROWS,
  CAMPAIGN_SCALE,
  INITIAL_TASKS,
  KPI_BY_FILTER,
  PIPELINE_STAGES,
  RECENT_ACTIVITY,
  UPCOMING_MEETINGS,
  type CampaignFilter,
} from "@/config/dashboard";
import { ReplySentimentChart } from "@/components/charts/ReplySentimentChart";
import { useWorkspace } from "@/components/layout/WorkspaceContext";

export function DashboardPageView() {
  const { greeting, navigateTo } = useWorkspace();
  const [selectedCampaign, setSelectedCampaign] =
    useState<CampaignFilter>("All campaigns");
  const [filterOpen, setFilterOpen] = useState(false);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [upcomingMeetings, setUpcomingMeetings] = useState(UPCOMING_MEETINGS);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/dashboard?campaign=${encodeURIComponent(selectedCampaign)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            tasks?: typeof INITIAL_TASKS;
            upcomingMeetings?: typeof UPCOMING_MEETINGS;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.tasks)) setTasks(data.tasks);
          if (Array.isArray(data.upcomingMeetings)) {
            setUpcomingMeetings(data.upcomingMeetings.slice(0, 5));
          }
        }
      )
      .catch(() => {
        // Fallback to local defaults
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCampaign]);

  const kpis = KPI_BY_FILTER[selectedCampaign];

  const toggleTask = async (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { tasks?: typeof INITIAL_TASKS };
        if (Array.isArray(data.tasks)) setTasks(data.tasks);
      }
    } catch {
      // Keep optimistic toggle
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 pb-8 sm:px-6">
      {/* Header & Campaign Filter */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
            {greeting}
          </h1>
          <p className="mt-1 text-xs text-[#8b9892] sm:text-[13px]">
            A complete view of your sales activity, pipeline and team workload.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-lg border border-[#9bd9b2]/15 bg-[#111717]/95 px-3 py-1.5 text-xs font-medium text-[#d6e2dc] transition-colors hover:border-[#bcff01]/45"
            >
              <span>{selectedCampaign}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#8b9892]" />
            </button>
            {filterOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-44 rounded-xl border border-[#9bd9b2]/15 bg-[#111717]/98 p-1.5 shadow-2xl backdrop-blur-xl">
                {CAMPAIGN_FILTERS.map((camp) => (
                  <button
                    key={camp}
                    type="button"
                    onClick={() => {
                      setSelectedCampaign(camp);
                      setFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      selectedCampaign === camp
                        ? "bg-[#2a4c3c]/60 text-[#bcff01]"
                        : "text-[#c8d4cf] hover:bg-[#1a2221] hover:text-white"
                    }`}
                  >
                    <span>{camp}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="font-mono text-[11px] text-[#75847e]">
            Updated 2m ago
          </span>
        </div>
      </div>

      {/* Row 1: 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 backdrop-blur-md transition-colors hover:border-[#9bd9b2]/20"
            >
              <div className="flex items-center justify-between text-[#8b9892]">
                <span className="text-[11.5px] font-medium">{kpi.label}</span>
                <Icon className="h-3.5 w-3.5 text-[#75847e]" strokeWidth={1.7} />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-[#eef2f0]">
                {kpi.value}
              </p>
              <p className="mt-1 font-mono text-[11px] font-medium text-[#b3d83b]">
                {kpi.delta}
              </p>
            </div>
          );
        })}
      </div>

      {/* Row 2: Reply Sentiment Line Graph (8 cols) + Lead Pipeline (4 cols) */}
      <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <ReplySentimentChart
          campaignFactor={CAMPAIGN_SCALE[selectedCampaign]}
          campaignName={selectedCampaign}
        />

        <section className="rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 sm:p-5 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#8b9892]" strokeWidth={1.7} />
            <h2 className="text-sm font-semibold text-[#eef2f0]">
              Lead pipeline
            </h2>
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#7f8e88]">
            Stage conversion and volume
          </p>

          <div className="mt-5 flex flex-col gap-4">
            {PIPELINE_STAGES.map((stage) => (
              <div
                key={stage.label}
                className="grid grid-cols-[72px_1fr_34px] items-center gap-3 text-xs"
              >
                <span className="text-[#96a49e]">{stage.label}</span>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.04]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${stage.pct}%`,
                      backgroundColor: stage.color,
                    }}
                  />
                </div>
                <span className="text-right font-mono text-[11px] text-[#cdd7d3]">
                  {stage.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 3: Campaign Performance (7 cols) + Upcoming Meetings (5 cols) */}
      <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <section className="rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 sm:p-5 lg:col-span-7">
          <div className="grid grid-cols-[1fr_72px_72px_72px] items-center border-b border-white/[0.06] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Megaphone
                  className="h-4 w-4 text-[#8b9892]"
                  strokeWidth={1.7}
                />
                <h2 className="text-sm font-semibold text-[#eef2f0]">
                  Campaign performance
                </h2>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#7f8e88]">
                Volume, reply rate and qualified leads
              </p>
            </div>
            <span className="text-right font-mono text-[10px] tracking-wider text-[#75847e] uppercase">
              Sent
            </span>
            <span className="text-right font-mono text-[10px] tracking-wider text-[#75847e] uppercase">
              Reply
            </span>
            <span className="text-right font-mono text-[10px] tracking-wider text-[#75847e] uppercase">
              Qualified
            </span>
          </div>

          <div className="divide-y divide-white/[0.05]">
            {CAMPAIGN_ROWS.map((row) => (
              <div
                key={row.name}
                className="grid grid-cols-[1fr_72px_72px_72px] items-center py-2.5 text-xs"
              >
                <span className="font-medium text-[#d6e2dc]">{row.name}</span>
                <span className="text-right font-mono text-[#cdd7d3]">
                  {row.sent}
                </span>
                <span
                  className={`text-right font-mono font-medium ${row.replyColor}`}
                >
                  {row.reply}
                </span>
                <span className="text-right font-mono text-[#cdd7d3]">
                  {row.qualified}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigateTo("campaigns")}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#b3d83b] transition-colors hover:text-[#bcff01]"
          >
            <span>View all campaigns</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        <section className="rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Calendar
                  className="h-4 w-4 text-[#8b9892]"
                  strokeWidth={1.7}
                />
                <h2 className="text-sm font-semibold text-[#eef2f0]">
                  Upcoming meetings
                </h2>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#7f8e88]">
                Your next 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo("meetings")}
              className="rounded-lg border border-white/[0.08] bg-[#161e1d] px-2.5 py-1 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-[#bcff01]/40 hover:text-white"
            >
              Open calendar
            </button>
          </div>

          <div className="divide-y divide-white/[0.05]">
            {upcomingMeetings.map((m) => (
              <div
                key={`${m.day}-${m.time}-${m.company}`}
                className="grid grid-cols-[58px_72px_1fr_auto] items-center gap-2 py-2.5 text-xs"
              >
                <span
                  className={`truncate font-mono text-[10.5px] font-semibold ${
                    m.isToday ? "text-[#b3d83b]" : "text-[#75847e]"
                  }`}
                >
                  {m.day}
                </span>
                <span className="font-mono text-[11px] text-[#cdd7d3]">
                  {m.time}
                </span>
                <span className="truncate font-medium text-[#eef2f0]">
                  {m.company}
                </span>
                <span className="truncate text-[11px] text-[#7f8e88]">
                  {m.topic}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 4: Recent Activity (5 cols) + Priority Tasks (4 cols) + Mailbox Health (3 cols) */}
      <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <section className="rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 sm:p-5 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#8b9892]" strokeWidth={1.7} />
            <h2 className="text-sm font-semibold text-[#eef2f0]">
              Recent activity
            </h2>
          </div>
          <div className="flex flex-col gap-2.5">
            {RECENT_ACTIVITY.map((act) => (
              <div
                key={act.text}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2 text-[#a7b4ae]">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#4d9472]" />
                  <span className="truncate">{act.text}</span>
                </span>
                <span className="shrink-0 font-mono text-[10.5px] text-[#75847e]">
                  {act.time}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 sm:p-5 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 text-[#8b9892]"
              strokeWidth={1.7}
            />
            <h2 className="text-sm font-semibold text-[#eef2f0]">
              Priority tasks
            </h2>
          </div>
          <div className="flex flex-col gap-2">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                className="flex items-center gap-2.5 text-left text-xs transition-colors hover:text-white"
              >
                {task.done ? (
                  <CheckSquare className="h-4 w-4 shrink-0 text-[#c1ed38]" />
                ) : (
                  <Square className="h-4 w-4 shrink-0 text-[#4d9472]" />
                )}
                <span
                  className={
                    task.done
                      ? "text-[#75847e] line-through"
                      : "text-[#cdd7d3]"
                  }
                >
                  {task.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section
          onClick={() => navigateTo("mailboxes")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigateTo("mailboxes");
            }
          }}
          className="cursor-pointer rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 transition-colors hover:border-[#bcff01]/35 sm:p-5 lg:col-span-3"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 text-[#8b9892]"
              strokeWidth={1.7}
            />
            <h2 className="text-sm font-semibold text-[#eef2f0]">
              Mailbox health
            </h2>
          </div>
          <p className="mt-3 text-xl font-semibold tracking-tight text-[#c1ed38]">
            4 / 4 connected
          </p>
          <p className="mt-1 text-xs text-[#8b9892]">98.7% healthy</p>
          <p className="mt-3 font-mono text-[11px] text-[#75847e]">
            12.4K sends this month
          </p>
        </section>
      </div>
    </div>
  );
}
