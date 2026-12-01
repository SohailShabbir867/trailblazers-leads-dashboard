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
} from "lucide-react";
import { INBOX_MAILBOX_FILTERS, type MailboxFilter } from "@/config/inbox";
import type {
  InboxMeeting,
  MeetingListItem,
  MeetingStatus,
} from "@/types";
import { BookMeetingPopover } from "@/components/inbox/BookMeetingPopover";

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
    classes: "border-[#38bdf8]/30 bg-[#10202b] text-[#7dd3fc]",
  },
  missed: {
    label: "Missed",
    dot: "#fb7185",
    classes: "border-rose-400/35 bg-[#2a131a] text-[#fda4af]",
  },
  completed: {
    label: "Completed",
    dot: "#a3e635",
    classes: "border-[#bcff01]/30 bg-[#18291d] text-[#c1ed38]",
  },
};

export function MeetingsPageView() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [summary, setSummary] = useState<MeetingSummary>(EMPTY_SUMMARY);
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<MeetingFilterTab>("all");
  const [mailboxFilter, setMailboxFilter] =
    useState<MailboxFilter>("All mailboxes");
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Book Meeting Modal state
  const [bookOpen, setBookOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [leadDropdownOpen, setLeadDropdownOpen] = useState(false);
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
    try {
      const res = await fetch("/api/meetings", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        meetings?: MeetingListItem[];
        summary?: MeetingSummary;
        leads?: LeadOption[];
      };
      applyMeetingsPayload(data);
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/meetings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            meetings?: MeetingListItem[];
            summary?: MeetingSummary;
            leads?: LeadOption[];
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.meetings)) setMeetings(data.meetings);
          if (data.summary) setSummary(data.summary);
          if (Array.isArray(data.leads)) {
            setLeads(data.leads);
            const firstActive = data.leads.find((l) => !l.suppressed);
            setSelectedLeadId((prev) => prev || firstActive?.id || "");
          }
        }
      )
      .catch(() => {
        // Ignore transient network errors
      })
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
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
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

  const handleStatusChange = async (
    meetingId: string,
    status: MeetingStatus
  ) => {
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
      // Keep UI unchanged on failure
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
        showToast("Meeting booked & synced to thread");
      }
    } catch {
      // Ignore error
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
      label: "Booked today",
      count: summary.bookedToday,
      detail: "Scheduled from today's activity",
      icon: CalendarCheck2,
      accentText: "text-[#bcff01]",
      accentBorder: "border-[#bcff01]/40",
      iconBg: "bg-[#1a2e1f] text-[#bcff01]",
    },
    {
      id: "upcoming" as const,
      label: "Upcoming",
      count: summary.upcoming,
      detail: "Confirmed calls on calendar",
      icon: CalendarClock,
      accentText: "text-[#38bdf8]",
      accentBorder: "border-[#38bdf8]/40",
      iconBg: "bg-[#11222e] text-[#38bdf8]",
    },
    {
      id: "missed" as const,
      label: "Missed",
      count: summary.missed,
      detail: "Needs follow-up or reschedule",
      icon: AlertCircle,
      accentText: "text-[#fb7185]",
      accentBorder: "border-rose-400/40",
      iconBg: "bg-[#2b141c] text-[#fb7185]",
    },
  ];

  const filterTabs: { id: MeetingFilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: summary.total },
    { id: "booked_today", label: "Booked today", count: summary.bookedToday },
    { id: "upcoming", label: "Upcoming", count: summary.upcoming },
    { id: "missed", label: "Missed", count: summary.missed },
    { id: "completed", label: "Completed", count: summary.completed },
  ];

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 pb-10 sm:px-6">
      {/* Header Row */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Meetings
            </h1>
            <span className="rounded-full border border-[#9bd9b2]/20 bg-[#131d1b] px-2.5 py-0.5 font-mono text-[10.5px] text-[#9bd9b2]">
              Cal.com Sync
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#8b9892]">
            Track meetings booked today, upcoming discovery calls, and missed
            sessions — jump straight into any lead thread.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toastMessage && (
            <span className="rounded-lg border border-[#bcff01]/35 bg-[#192b1e] px-2.5 py-1 font-mono text-[11px] text-[#bcff01]">
              {toastMessage}
            </span>
          )}
          <button
            type="button"
            onClick={() => setBookOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] shadow-[0_0_16px_rgba(188,255,1,0.22)] transition-colors hover:bg-[#bcff01]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
            Book Meeting
          </button>
        </div>
      </div>

      {/* 3 Primary Summary Cards: Booked today, Upcoming, Missed */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = activeTab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                setActiveTab((prev) => (prev === card.id ? "all" : card.id))
              }
              aria-pressed={isSelected}
              className={`group flex items-start justify-between rounded-xl border bg-[#111717]/92 p-4 text-left transition-all hover:bg-[#151d1c] ${
                isSelected
                  ? `${card.accentBorder} shadow-[0_0_24px_rgba(0,0,0,0.45)]`
                  : "border-white/[0.06]"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-[#96a49e]">
                  {card.label}
                </span>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span
                    className={`font-mono text-2xl font-bold tracking-tight ${card.accentText}`}
                  >
                    {loading ? "—" : card.count}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#75847e]">{card.detail}</p>
              </div>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] ${card.iconBg}`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.9} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-white/[0.06] bg-[#111717]/85 p-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Status Pill Tabs */}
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#2a4c3c]/75 text-[#bcff01] ring-1 ring-[#bcff01]/35"
                    : "bg-[#171f1e] text-[#96a49e] hover:bg-[#1d2725] hover:text-white"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? "bg-[#122019] text-[#d6feb8]"
                      : "bg-[#0e1413] text-[#75847e]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Mailbox Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7d77]" />
            <input
              id="meetings-search"
              name="meetingsSearch"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lead, company, topic..."
              aria-label="Search meetings"
              className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#6e7d77] focus:border-[#bcff01]/45 focus:outline-none"
            />
          </div>

          <div className="relative" ref={mailboxRef}>
            <button
              type="button"
              onClick={() => setMailboxOpen((p) => !p)}
              aria-expanded={mailboxOpen}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0b100f] px-3 py-1.5 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45"
            >
              <Mail className="h-3.5 w-3.5 text-[#bcff01]" />
              <span>{mailboxFilter}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#8b9892] transition-transform ${
                  mailboxOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {mailboxOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-56 rounded-xl border border-[#9bd9b2]/18 bg-[#111717]/98 p-1.5 shadow-2xl backdrop-blur-xl">
                {INBOX_MAILBOX_FILTERS.map((mb) => {
                  const selected = mailboxFilter === mb;
                  return (
                    <button
                      key={mb}
                      type="button"
                      onClick={() => {
                        setMailboxFilter(mb);
                        setMailboxOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                        selected
                          ? "bg-[#2a4c3c]/60 text-[#bcff01]"
                          : "text-[#cdd7d3] hover:bg-[#1a2221]"
                      }`}
                    >
                      <span className="truncate">{mb}</span>
                      {selected && <Check className="h-3 w-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Meetings List */}
      <div className="mt-3.5 flex flex-col gap-2.5">
        {loading ? (
          <div className="rounded-xl border border-white/[0.06] bg-[#111717]/90 p-8 text-center text-xs text-[#7c8c86]">
            Loading scheduled meetings...
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-white/[0.06] bg-[#111717]/90 px-6 py-10 text-center">
            <Calendar className="h-8 w-8 text-[#4d9472]" strokeWidth={1.6} />
            <p className="mt-3 text-sm font-semibold text-white">
              No meetings match this view
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#8b9892]">
              Switch filters above or book a new call with a lead.
            </p>
          </div>
        ) : (
          filteredMeetings.map((m) => {
            const statusMeta = STATUS_BADGES[m.resolvedStatus];
            return (
              <article
                key={m.id}
                className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 transition-colors hover:border-[#9bd9b2]/20 lg:flex-row lg:items-center lg:justify-between"
              >
                {/* Left: Lead + Meeting Details */}
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${m.avatarTone}`}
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
                          className="h-1.5 w-1.5 rounded-full"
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

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#96a49e]">
                      <span className="font-medium text-[#eef2f0]">
                        {m.leadName}
                      </span>
                      <span className="text-[#4a5752]">·</span>
                      <span>{m.company}</span>
                      <span className="text-[#4a5752]">·</span>
                      <span className="font-mono text-[11px] text-[#7c8c86]">
                        {m.email}
                      </span>
                      <span className="text-[#4a5752]">·</span>
                      <span className="font-mono text-[11px] text-[#4d9472]">
                        {m.mailbox}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#0b100f] px-2.5 py-1 font-mono text-[#d6e2dc]">
                        <Calendar className="h-3 w-3 text-[#bcff01]" />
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

                {/* Right: Status Actions & Open in thread */}
                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  {m.resolvedStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(m.id, "completed")}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-[#bcff01]/35 hover:text-[#bcff01]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </button>
                  )}

                  {m.resolvedStatus !== "missed" ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(m.id, "missed")}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-rose-400/40 hover:text-[#fda4af]"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Mark missed
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(m.id, "upcoming")}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-[#38bdf8]/40 hover:text-[#7dd3fc]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore upcoming
                    </button>
                  )}

                  <a
                    href={m.joinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#9bd9b2] transition-colors hover:border-[#9bd9b2]/35 hover:text-white"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Cal link
                  </a>

                  <button
                    type="button"
                    onClick={() => openInThread(m.threadId)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#bcff01]/40 bg-[#1a2e1f] px-3 py-1.5 text-xs font-semibold text-[#bcff01] transition-colors hover:bg-[#bcff01] hover:text-[#050908]"
                  >
                    <span>Open in thread</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Book Meeting Modal (picks lead + reuses BookMeetingPopover) */}
      {bookOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Schedule meeting for lead"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-[360px] rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Select lead to schedule
              </span>
              <button
                type="button"
                onClick={() => setBookOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Lead Selector */}
            <div className="relative mb-3">
              <button
                type="button"
                onClick={() => setLeadDropdownOpen((p) => !p)}
                className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-left text-xs text-[#eef2f0] hover:border-[#bcff01]/40"
              >
                <span className="truncate">
                  {selectedLead
                    ? `${selectedLead.leadName} · ${selectedLead.company}`
                    : "Choose a lead..."}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8b9892]" />
              </button>

              {leadDropdownOpen && (
                <div className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                  {leads
                    .filter((l) => !l.suppressed)
                    .map((lead) => (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => {
                          setSelectedLeadId(lead.id);
                          setLeadDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          selectedLeadId === lead.id
                            ? "bg-[#2a4c3c]/70 text-[#bcff01]"
                            : "text-[#cdd7d3] hover:bg-[#17201e]"
                        }`}
                      >
                        <span className="truncate">
                          {lead.leadName} ({lead.company})
                        </span>
                        {selectedLeadId === lead.id && (
                          <Check className="h-3 w-3 shrink-0" />
                        )}
                      </button>
                    ))}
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
