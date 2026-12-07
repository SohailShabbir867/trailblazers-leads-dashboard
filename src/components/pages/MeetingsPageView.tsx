"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CalendarCheck2,
  CalendarClock,
  AlertCircle,
  ArrowUpRight,
  Search,
  Mail,
  ChevronDown,
  Check,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Plus,
  RotateCcw,
  X,
  Copy,
  RefreshCw,
} from "lucide-react";
import type {
  InboxMeeting,
  MeetingListItem,
  MeetingStatus,
} from "@/types";
import { BookMeetingPopover } from "@/components/inbox/BookMeetingPopover";
import { SectionSkeleton, Spinner } from "@/components/ui/LoadingState";

type MeetingFilterTab =
  | "all"
  | "booked_today"
  | "upcoming"
  | "missed"
  | "completed";

interface MeetingSummary {
  total: number;
  bookedToday: number;
  upcoming: number;
  missed: number;
  completed: number;
}

interface LeadOption {
  id: string;
  leadName: string;
  company: string;
  email: string;
  mailbox: string;
  suppressed: boolean;
}

const EMPTY_SUMMARY: MeetingSummary = {
  total: 0,
  bookedToday: 0,
  upcoming: 0,
  missed: 0,
  completed: 0,
};

const STATUS_BADGES: Record<
  MeetingStatus,
  { label: string; dot: string; classes: string }
> = {
  upcoming: {
    label: "Upcoming",
    dot: "#38bdf8",
    classes: "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]",
  },
  missed: {
    label: "Missed",
    dot: "#fb7185",
    classes: "border-rose-400/35 bg-[#2a131a] text-[#fda4af]",
  },
  completed: {
    label: "Completed",
    dot: "#a3e635",
    classes: "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]",
  },
};

export function MeetingsPageView() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [summary, setSummary] = useState<MeetingSummary>(EMPTY_SUMMARY);
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [mailboxes, setMailboxes] = useState<string[]>([
    "All mailboxes",
    "contact@devsohail.tech",
    "support@roombridge.site",
  ]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<MeetingFilterTab>("all");
  const [mailboxFilter, setMailboxFilter] = useState<string>("All mailboxes");
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Book Meeting Modal state
  const [bookOpen, setBookOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [leadSearch, setLeadSearch] = useState("");
  const [leadDropdownOpen, setLeadDropdownOpen] = useState(false);
  const [updatingMeetingId, setUpdatingMeetingId] = useState<string | null>(
    null
  );
  const [copiedJoinId, setCopiedJoinId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const mailboxRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2600);
  };

  const applyMeetingsPayload = (data: {
    meetings?: MeetingListItem[];
    summary?: MeetingSummary;
    leads?: LeadOption[];
  }) => {
    if (Array.isArray(data.meetings)) setMeetings(data.meetings);
    if (data.summary) setSummary(data.summary);
    if (Array.isArray(data.leads)) {
      setLeads(data.leads);
      const firstActive = data.leads.find((l) => !l.suppressed);
      setSelectedLeadId((prev) => prev || firstActive?.id || "");
    }
  };

  const refreshMeetings = async () => {
    setRefreshing(true);
    try {
      const [mRes, lRes] = await Promise.all([
        fetch("/api/meetings", { cache: "no-store" }),
        fetch("/api/leads", { cache: "no-store" }),
      ]);
      if (mRes.ok) {
        const data = (await mRes.json()) as {
          meetings?: MeetingListItem[];
          summary?: MeetingSummary;
          leads?: LeadOption[];
        };
        applyMeetingsPayload(data);
      }
      if (lRes.ok) {
        const lData = (await lRes.json()) as { mailboxes?: string[] };
        if (Array.isArray(lData.mailboxes) && lData.mailboxes.length > 0) {
          setMailboxes(["All mailboxes", ...lData.mailboxes]);
        }
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/meetings", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/leads", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([mData, lData]) => {
        if (cancelled) return;
        if (mData) applyMeetingsPayload(mData);
        if (
          lData &&
          Array.isArray(lData.mailboxes) &&
          lData.mailboxes.length > 0
        ) {
          setMailboxes(["All mailboxes", ...lData.mailboxes]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        mailboxRef.current &&
        !mailboxRef.current.contains(e.target as Node)
      ) {
        setMailboxOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setBookOpen(false);
        setMailboxOpen(false);
        setLeadDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const mailboxScoped = useMemo(() => {
    if (mailboxFilter === "All mailboxes") return meetings;
    return meetings.filter((m) => m.mailbox === mailboxFilter);
  }, [meetings, mailboxFilter]);

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mailboxScoped.filter((m) => {
      if (activeTab === "booked_today" && !m.isBookedToday) return false;
      if (activeTab === "upcoming" && m.resolvedStatus !== "upcoming") {
        return false;
      }
      if (activeTab === "missed" && m.resolvedStatus !== "missed") return false;
      if (activeTab === "completed" && m.resolvedStatus !== "completed") {
        return false;
      }
      if (q) {
        const hay =
          `${m.leadName} ${m.company} ${m.title} ${m.serviceType} ${m.email} ${m.campaign}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mailboxScoped, activeTab, searchQuery]);

  const filteredLeadChoices = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    const active = leads.filter((l) => !l.suppressed);
    if (!q) return active.slice(0, 40);
    return active
      .filter((l) =>
        `${l.leadName} ${l.company} ${l.email}`.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [leads, leadSearch]);

  const handleStatusChange = async (
    meetingId: string,
    status: MeetingStatus
  ) => {
    setUpdatingMeetingId(meetingId);
    try {
      const res = await fetch(`/api/meetings/${encodeURIComponent(meetingId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          meetings?: MeetingListItem[];
          summary?: MeetingSummary;
        };
        if (Array.isArray(data.meetings)) setMeetings(data.meetings);
        if (data.summary) setSummary(data.summary);
        showToast(`Meeting marked as ${status}`);
      }
    } catch {
      showToast("Failed to update status");
    } finally {
      setUpdatingMeetingId(null);
    }
  };

  const handleBookMeeting = async (meeting: Omit<InboxMeeting, "id">) => {
    if (!selectedLeadId) return;
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(selectedLeadId)}/meetings`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(meeting),
        }
      );
      if (res.ok) {
        setBookOpen(false);
        await refreshMeetings();
        showToast("Meeting booked & synced to Inbox");
      }
    } catch {
      showToast("Unable to book meeting");
    }
  };

  const handleCopyJoinUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedJoinId(id);
      showToast("Meeting link copied");
      setTimeout(() => setCopiedJoinId(null), 1600);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const openInThread = (threadId: string) => {
    router.push(`/inbox?threadId=${encodeURIComponent(threadId)}`);
  };

  const selectedLead =
    leads.find((l) => l.id === selectedLeadId) ??
    leads.find((l) => !l.suppressed);

  const summaryCards = [
    {
      id: "booked_today" as const,
      label: "Booked Today",
      count: summary.bookedToday,
      detail: "Scheduled from today's outreach",
      icon: CalendarCheck2,
      accentText: "text-[#bcff01]",
      accentBorder: "border-[#bcff01]/45",
      iconBg: "bg-[#1a2e1f] text-[#bcff01]",
    },
    {
      id: "upcoming" as const,
      label: "Upcoming Calls",
      count: summary.upcoming,
      detail: "Confirmed discovery & demo calls",
      icon: CalendarClock,
      accentText: "text-[#38bdf8]",
      accentBorder: "border-[#38bdf8]/45",
      iconBg: "bg-[#11222e] text-[#38bdf8]",
    },
    {
      id: "completed" as const,
      label: "Completed",
      count: summary.completed,
      detail: "Finished discovery sessions",
      icon: CheckCircle2,
      accentText: "text-[#a3e635]",
      accentBorder: "border-[#a3e635]/45",
      iconBg: "bg-[#18291d] text-[#a3e635]",
    },
    {
      id: "missed" as const,
      label: "Missed / Follow-up",
      count: summary.missed,
      detail: "Needs reschedule outreach",
      icon: AlertCircle,
      accentText: "text-[#fb7185]",
      accentBorder: "border-rose-400/45",
      iconBg: "bg-[#2b141c] text-[#fb7185]",
    },
  ];

  const filterTabs: { id: MeetingFilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: summary.total },
    { id: "booked_today", label: "Booked today", count: summary.bookedToday },
    { id: "upcoming", label: "Upcoming", count: summary.upcoming },
    { id: "completed", label: "Completed", count: summary.completed },
    { id: "missed", label: "Missed", count: summary.missed },
  ];

  return (
    <div className="mx-auto w-full max-w-[1560px] pl-16 pr-4 pb-10 sm:pl-20 sm:pr-7">
      {/* Hero Header */}
      <header className="mb-4 rounded-2xl border border-white/[0.08] bg-[#0e1514]/95 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-balance text-white sm:text-2xl">
                Meetings &amp; Discovery Calls
              </h1>
              <span className="rounded-full border border-[#9bd9b2]/25 bg-[#131d1b] px-2.5 py-0.5 font-mono text-[10.5px] text-[#9bd9b2]">
                Cal.com Sync
              </span>
            </div>
            <p className="mt-1 text-xs text-pretty text-[#a7b8b1]">
              Track scheduled discovery calls across your campaigns, copy join
              links, update call outcomes, and jump directly into lead threads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toastMessage && (
              <span
                role="status"
                aria-live="polite"
                className="rounded-lg border border-[#bcff01]/40 bg-[#192b1e] px-2.5 py-1.5 font-mono text-[11px] text-[#bcff01]"
              >
                {toastMessage}
              </span>
            )}
            <button
              type="button"
              onClick={refreshMeetings}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#131b1a] px-3 py-2 text-xs font-medium text-[#d8e3de] hover:border-[#9bd9b2]/45 hover:text-white"
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-3.5 ${refreshing ? "animate-spin text-[#bcff01]" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setBookOpen(true)}
              disabled={leads.length === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] transition-colors hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="size-3.5" strokeWidth={2.3} aria-hidden="true" />
              <span>Book Meeting</span>
            </button>
          </div>
        </div>
      </header>

      {loading ? (
        <SectionSkeleton cards={4} rows={4} />
      ) : (
        <>
          {/* 4-Card KPI Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((card) => {
              const Icon = card.icon;
              const isSelected = activeTab === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() =>
                    setActiveTab((prev) =>
                      prev === card.id ? "all" : card.id
                    )
                  }
                  aria-pressed={isSelected}
                  className={`group flex cursor-pointer items-start justify-between rounded-2xl border bg-[#111717]/95 p-4 text-left transition-colors hover:bg-[#151d1c] ${
                    isSelected ? card.accentBorder : "border-white/[0.07]"
                  }`}
                >
                  <div>
                    <span className="text-xs font-medium text-[#b2c2bb]">
                      {card.label}
                    </span>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span
                        className={`font-mono text-2xl font-bold tabular-nums ${card.accentText}`}
                      >
                        {card.count}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
                      {card.detail}
                    </p>
                  </div>
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] ${card.iconBg}`}
                  >
                    <Icon className="size-4.5" strokeWidth={1.9} aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Filters Toolbar */}
          <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-white/[0.07] bg-[#111717]/90 p-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter meetings by status"
              className="flex flex-wrap items-center gap-1.5"
            >
              {filterTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#2a4c3c]/75 text-[#bcff01] ring-1 ring-[#bcff01]/35"
                        : "bg-[#171f1e] text-[#a7b8b1] hover:bg-[#1d2725] hover:text-white"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        active
                          ? "bg-[#122019] text-[#d6feb8]"
                          : "bg-[#0e1413] text-[#a7b8b1]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#8b9892]"
                />
                <input
                  id="meetings-search"
                  name="meetingsSearch"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search lead, company, topic..."
                  aria-label="Search meetings"
                  className="w-full rounded-xl border border-white/[0.09] bg-[#0b100f] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div className="relative" ref={mailboxRef}>
                <button
                  type="button"
                  onClick={() => setMailboxOpen((p) => !p)}
                  aria-expanded={mailboxOpen}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0b100f] px-3 py-1.5 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45"
                >
                  <Mail className="size-3.5 text-[#bcff01]" aria-hidden="true" />
                  <span>{mailboxFilter}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-3.5 text-[#8b9892] transition-transform ${
                      mailboxOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {mailboxOpen && (
                  <div className="absolute right-0 z-30 mt-1.5 w-60 rounded-xl border border-[#9bd9b2]/20 bg-[#111717]/98 p-1.5 shadow-2xl">
                    {mailboxes.map((mb) => {
                      const selected = mailboxFilter === mb;
                      return (
                        <button
                          key={mb}
                          type="button"
                          onClick={() => {
                            setMailboxFilter(mb);
                            setMailboxOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                            selected
                              ? "bg-[#2a4c3c]/60 text-[#bcff01]"
                              : "text-[#cdd7d3] hover:bg-[#1a2221]"
                          }`}
                        >
                          <span className="truncate font-mono">{mb}</span>
                          {selected && <Check className="size-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Meetings Cards List */}
          <div className="mt-3.5 flex flex-col gap-2.5">
            {filteredMeetings.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-white/[0.07] bg-[#111717]/92 px-6 py-12 text-center">
                <Calendar
                  className="size-8 text-[#4d9472]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-white">
                  {meetings.length === 0
                    ? "No meetings booked yet"
                    : "No meetings match this filter"}
                </p>
                <p className="mt-1 max-w-md text-xs text-pretty text-[#a7b8b1]">
                  {leads.length > 0
                    ? "Schedule your first discovery call with any prospect from your 328-lead pipeline."
                    : "Import leads in the Leads directory first, then book calls straight from Inbox or here."}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {leads.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setBookOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01]"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>Book First Meeting</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => router.push("/leads")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01]"
                    >
                      <span>Open Leads</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              filteredMeetings.map((m) => {
                const statusMeta = STATUS_BADGES[m.resolvedStatus];
                const isUpdating = updatingMeetingId === m.id;
                return (
                  <article
                    key={m.id}
                    className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-[#111717]/95 p-4 transition-colors hover:border-[#9bd9b2]/25 xl:flex-row xl:items-center xl:justify-between"
                  >
                    {/* Left: Lead + Meeting Details */}
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${m.avatarTone}`}
                      >
                        {m.initials}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold text-white">
                            {m.title}
                          </h2>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${statusMeta.classes}`}
                          >
                            <span
                              aria-hidden="true"
                              className="size-1.5 rounded-full"
                              style={{ backgroundColor: statusMeta.dot }}
                            />
                            {statusMeta.label}
                          </span>
                          {m.isBookedToday && (
                            <span className="rounded-full border border-[#bcff01]/35 bg-[#1b2d1f] px-2 py-0.5 font-mono text-[10px] font-medium text-[#bcff01]">
                              Booked today
                            </span>
                          )}
                          {m.isScheduledToday && (
                            <span className="rounded-full border border-[#38bdf8]/35 bg-[#10202b] px-2 py-0.5 font-mono text-[10px] font-medium text-[#7dd3fc]">
                              Today
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#a7b8b1]">
                          <span className="font-medium text-[#eef2f0]">
                            {m.leadName}
                          </span>
                          <span className="text-[#4a5752]">·</span>
                          <span>{m.company}</span>
                          <span className="text-[#4a5752]">·</span>
                          <span className="font-mono text-[11px] text-[#c8d6d0]">
                            {m.email}
                          </span>
                          <span className="text-[#4a5752]">·</span>
                          <span className="font-mono text-[11px] text-[#9bd9b2]">
                            {m.mailbox}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1 font-mono text-[#d6e2dc]">
                            <Calendar
                              className="size-3 text-[#bcff01]"
                              aria-hidden="true"
                            />
                            {m.when}
                          </span>
                          <span className="rounded-lg border border-white/[0.06] bg-[#161e1d] px-2.5 py-1 text-[#cdd7d3]">
                            {m.serviceType}
                          </span>
                          <span className="rounded-lg border border-white/[0.06] bg-[#161e1d] px-2.5 py-1 font-mono text-[#9bd9b2]">
                            {m.campaign}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
                      {m.resolvedStatus !== "completed" && (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleStatusChange(m.id, "completed")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-[#bcff01]/40 hover:text-[#bcff01] disabled:opacity-50"
                        >
                          {isUpdating ? (
                            <Spinner className="size-3.5" />
                          ) : (
                            <CheckCircle2
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <span>Completed</span>
                        </button>
                      )}

                      {m.resolvedStatus !== "missed" ? (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleStatusChange(m.id, "missed")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-rose-400/40 hover:text-[#fda4af] disabled:opacity-50"
                        >
                          <XCircle className="size-3.5" aria-hidden="true" />
                          <span>Missed</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleStatusChange(m.id, "upcoming")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-[#38bdf8]/40 hover:text-[#7dd3fc] disabled:opacity-50"
                        >
                          <RotateCcw className="size-3.5" aria-hidden="true" />
                          <span>Restore Upcoming</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyJoinUrl(m.id, m.joinUrl)}
                        aria-label={`Copy link for ${m.title}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#c8d6d0] hover:border-white/25 hover:text-white"
                      >
                        {copiedJoinId === m.id ? (
                          <>
                            <Check
                              className="size-3 text-[#bcff01]"
                              aria-hidden="true"
                            />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" aria-hidden="true" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      <a
                        href={m.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#9bd9b2] transition-colors hover:border-[#9bd9b2]/40 hover:text-white"
                      >
                        <ExternalLink className="size-3" aria-hidden="true" />
                        <span>Join</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => openInThread(m.threadId)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#bcff01]/40 bg-[#1a2e1f] px-3 py-1.5 text-xs font-semibold text-[#bcff01] transition-colors hover:bg-[#bcff01] hover:text-[#050908]"
                      >
                        <span>Open Thread</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Book Meeting Modal (searchable lead selector + BookMeetingPopover) */}
      {bookOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Schedule meeting for lead"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-[390px] rounded-2xl border border-[#9bd9b2]/25 bg-[#111717] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Select lead to schedule
              </span>
              <button
                type="button"
                onClick={() => setBookOpen(false)}
                aria-label="Close modal"
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-[#a7b8b1] hover:bg-white/[0.08] hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative mb-3">
              <button
                type="button"
                onClick={() => setLeadDropdownOpen((p) => !p)}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/[0.09] bg-[#0b100f] px-3 py-2 text-left text-xs text-[#eef2f0] hover:border-[#bcff01]/40"
              >
                <span className="truncate">
                  {selectedLead
                    ? `${selectedLead.leadName} · ${selectedLead.company}`
                    : "Choose a lead..."}
                </span>
                <ChevronDown className="size-3.5 shrink-0 text-[#8b9892]" />
              </button>

              {leadDropdownOpen && (
                <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1.5 shadow-2xl">
                  <input
                    type="text"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Filter leads by name or company..."
                    className="mb-1.5 w-full rounded-lg border border-white/[0.09] bg-[#090e0d] px-2.5 py-1.5 text-[11px] text-white placeholder:text-[#7c8c86] focus:border-[#bcff01]/45 focus:outline-none"
                  />
                  <div className="max-h-44 overflow-y-auto">
                    {filteredLeadChoices.map((lead) => (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => {
                          setSelectedLeadId(lead.id);
                          setLeadDropdownOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          selectedLeadId === lead.id
                            ? "bg-[#2a4c3c]/70 text-[#bcff01]"
                            : "text-[#cdd7d3] hover:bg-[#17201e]"
                        }`}
                      >
                        <span className="truncate">
                          {lead.leadName} ({lead.company})
                        </span>
                        {selectedLeadId === lead.id && (
                          <Check className="size-3 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {selectedLead && (
              <div className="[&>form]:static [&>form]:mt-0 [&>form]:w-full [&>form]:border-white/[0.08] [&>form]:bg-[#0b100f] [&>form]:shadow-none">
                <BookMeetingPopover
                  key={selectedLead.id}
                  company={selectedLead.company}
                  onCancel={() => setBookOpen(false)}
                  onConfirm={handleBookMeeting}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
