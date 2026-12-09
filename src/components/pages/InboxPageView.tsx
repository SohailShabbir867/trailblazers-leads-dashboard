"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  ChevronDown,
  Tag,
  Check,
  Megaphone,
  AlertTriangle,
} from "lucide-react";
import {
  DEFAULT_CAMPAIGN_TYPES,
  DEFAULT_DOMAIN_CAMPAIGN_RULES,
  INITIAL_INBOX_THREADS,
  INBOX_MAILBOX_FILTERS,
  INBOX_TAG_FILTERS,
  type MailboxFilter,
} from "@/config/inbox";
import type { InboxMeeting, InboxTag, InboxThread } from "@/types";
import {
  ConversationListPane,
  type OpenStatusFilter,
} from "@/components/inbox/ConversationListPane";
import { getThreadOpenSummary } from "@/components/inbox/openTracking";
import { ThreadViewPane } from "@/components/inbox/ThreadViewPane";
import { LeadDetailsPane } from "@/components/inbox/LeadDetailsPane";
import { useWorkspace } from "@/components/layout/WorkspaceContext";
import { SectionSkeleton } from "@/components/ui/LoadingState";

export function InboxPageView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedThreadId = searchParams.get("threadId");
  const requestedMailbox = searchParams.get("mailbox");
  const { setInboxUnreadCount } = useWorkspace();
  const [threads, setThreads] = useState<InboxThread[]>(INITIAL_INBOX_THREADS);
  const [loading, setLoading] = useState(true);
  const [sendingReply, setSendingReply] = useState(false);
  const [retryingMessageId, setRetryingMessageId] = useState<string | null>(
    null
  );
  const [mailboxList, setMailboxList] = useState<string[]>(() =>
    INBOX_MAILBOX_FILTERS.filter((m) => m !== "All mailboxes")
  );
  const [domainCampaignRules, setDomainCampaignRules] = useState<
    Record<string, string[]>
  >(DEFAULT_DOMAIN_CAMPAIGN_RULES);
  const [availableCampaigns, setAvailableCampaigns] = useState<string[]>([
    ...DEFAULT_CAMPAIGN_TYPES,
  ]);
  const [deliveryToast, setDeliveryToast] = useState<{
    text: string;
    tone: "success" | "error" | "info";
  } | null>(null);

  const [mailboxFilter, setMailboxFilter] = useState<MailboxFilter>(
    () => requestedMailbox || "All mailboxes"
  );
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [campaignFilter, setCampaignFilter] = useState<string>("All campaigns");
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [tagFilter, setTagFilter] = useState<"All" | InboxTag>("All");
  const [tagOpen, setTagOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [openFilter, setOpenFilter] = useState<OpenStatusFilter>("all");
  const [showLeadDetails, setShowLeadDetails] = useState(true);
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    () => requestedThreadId ?? INITIAL_INBOX_THREADS[0]?.id ?? ""
  );

  const filterBarRef = useRef<HTMLDivElement>(null);

  const showDeliveryToast = (
    text: string,
    tone: "success" | "error" | "info" = "info"
  ) => {
    setDeliveryToast({ text, tone });
    setTimeout(() => setDeliveryToast(null), 4000);
  };

  // Sync threads, Mailflare mailboxes & domain-to-campaign rules on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/inbox", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            threads?: InboxThread[];
            unreadCount?: number;
            mailboxes?: string[];
            domainCampaignRules?: Record<string, string[]>;
            availableCampaigns?: string[];
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.threads)) {
            setThreads(data.threads);
            setInboxUnreadCount(data.threads.filter((t) => t.unread).length);
          }
          if (Array.isArray(data.mailboxes) && data.mailboxes.length > 0) {
            setMailboxList(data.mailboxes);
          }
          if (data.domainCampaignRules) {
            setDomainCampaignRules(data.domainCampaignRules);
          }
          if (Array.isArray(data.availableCampaigns)) {
            setAvailableCampaigns(data.availableCampaigns);
          }
        }
      )
      .catch(() => {
        // Keep initial fallback threads if offline
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [setInboxUnreadCount]);

  // Keep global sidebar badge in sync whenever threads update
  useEffect(() => {
    setInboxUnreadCount(threads.filter((t) => t.unread).length);
  }, [threads, setInboxUnreadCount]);

  // Gently poll Inbox every 20s while tab is visible so email open statuses update live
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      fetch("/api/inbox", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { threads?: InboxThread[] } | null) => {
          if (data && Array.isArray(data.threads)) {
            setThreads(data.threads);
          }
        })
        .catch(() => {});
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        filterBarRef.current &&
        !filterBarRef.current.contains(e.target as Node)
      ) {
        setMailboxOpen(false);
        setCampaignOpen(false);
        setTagOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const activeDomain =
    mailboxFilter !== "All mailboxes"
      ? mailboxFilter.split("@")[1]?.toLowerCase() ?? ""
      : "";

  const activeDomainAllowedCampaigns = activeDomain
    ? domainCampaignRules[activeDomain]
    : undefined;

  const mailboxOptions = useMemo(() => {
    const merged = Array.from(
      new Set([...mailboxList, ...threads.map((t) => t.mailbox)])
    );
    return ["All mailboxes", ...merged];
  }, [mailboxList, threads]);

  const campaignOptions = useMemo(() => {
    if (
      Array.isArray(activeDomainAllowedCampaigns) &&
      activeDomainAllowedCampaigns.length > 0
    ) {
      return ["All campaigns", ...activeDomainAllowedCampaigns];
    }
    return ["All campaigns", ...availableCampaigns];
  }, [activeDomainAllowedCampaigns, availableCampaigns]);

  // Scope mailbox AND automatically enforce domain's related campaigns only
  const mailboxScoped = useMemo(() => {
    if (mailboxFilter === "All mailboxes") return threads;
    return threads.filter((t) => {
      if (t.mailbox !== mailboxFilter) return false;
      if (
        Array.isArray(activeDomainAllowedCampaigns) &&
        activeDomainAllowedCampaigns.length > 0 &&
        !activeDomainAllowedCampaigns.includes(t.campaign)
      ) {
        return false;
      }
      return true;
    });
  }, [threads, mailboxFilter, activeDomainAllowedCampaigns]);

  const campaignScoped = useMemo(() => {
    if (campaignFilter === "All campaigns") return mailboxScoped;
    return mailboxScoped.filter((t) => t.campaign === campaignFilter);
  }, [mailboxScoped, campaignFilter]);

  const filteredThreads = useMemo(() => {
    return campaignScoped.filter((t) => {
      if (tagFilter !== "All" && t.tag !== tagFilter) return false;
      if (unreadOnly && !t.unread) return false;
      if (openFilter !== "all") {
        const openSummary = getThreadOpenSummary(t);
        if (openFilter === "opened" && !openSummary.hasOpened) return false;
        if (
          openFilter === "unopened" &&
          (openSummary.sentCount === 0 || openSummary.hasOpened)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [campaignScoped, tagFilter, unreadOnly, openFilter]);

  const effectiveThreadId = requestedThreadId ?? selectedThreadId;

  const activeThread = useMemo(() => {
    return (
      filteredThreads.find((t) => t.id === effectiveThreadId) ??
      threads.find((t) => t.id === effectiveThreadId) ??
      filteredThreads[0] ??
      threads[0]
    );
  }, [filteredThreads, effectiveThreadId, threads]);

  const activeTagMeta =
    INBOX_TAG_FILTERS.find((t) => t.id === tagFilter) ?? INBOX_TAG_FILTERS[0];
  const activeTagCount =
    tagFilter === "All"
      ? campaignScoped.length
      : campaignScoped.filter((t) => t.tag === tagFilter).length;

  const replaceThread = (updated: InboxThread) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const handleSelectThread = async (id: string) => {
    setSelectedThreadId(id);
    router.replace(`/inbox?threadId=${encodeURIComponent(id)}`, {
      scroll: false,
    });
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, unread: false } : t))
    );
    try {
      await fetch(`/api/inbox/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unread: false }),
      });
    } catch {
      // Optimistic state already updated
    }
  };

  const handleSendMessage = async (
    threadId: string,
    body: string,
    trackOpens = true
  ): Promise<boolean> => {
    setSendingReply(true);
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: body, trackOpens }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        thread?: InboxThread;
        delivery?: { sent: boolean; mode: string; error?: string };
        error?: string;
      };
      if (data.thread) replaceThread(data.thread);

      if (res.ok && data.delivery?.sent) {
        showDeliveryToast(
          data.delivery.mode === "gmail_smtp"
            ? "Sent via Gmail SMTP"
            : "Sent via Mailflare",
          "success"
        );
        return true;
      }

      const reason =
        data.delivery?.error ||
        data.error ||
        `Delivery failed (HTTP ${res.status})`;
      showDeliveryToast(`Failed: ${reason}`, "error");
      return false;
    } catch {
      showDeliveryToast("Network error while sending email", "error");
      return false;
    } finally {
      setSendingReply(false);
    }
  };

  const handleRetryMessage = async (
    threadId: string,
    messageId: string
  ): Promise<boolean> => {
    setRetryingMessageId(messageId);
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ retryMessageId: messageId }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        thread?: InboxThread;
        delivery?: { sent: boolean; mode: string; error?: string };
        error?: string;
      };
      if (data.thread) replaceThread(data.thread);

      if (res.ok && data.delivery?.sent) {
        showDeliveryToast(
          data.delivery.mode === "gmail_smtp"
            ? "Retry sent via Gmail SMTP"
            : "Retry succeeded via Mailflare",
          "success"
        );
        return true;
      }

      const reason =
        data.delivery?.error || data.error || "Retry failed via Mailflare";
      showDeliveryToast(`Retry failed: ${reason}`, "error");
      return false;
    } catch {
      showDeliveryToast("Network error during retry", "error");
      return false;
    } finally {
      setRetryingMessageId(null);
    }
  };

  const handleSendAiDraft = async (
    threadId: string,
    editedBody?: string,
    trackOpens = true
  ): Promise<boolean> => {
    setSendingReply(true);
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editedBody
              ? { action: "edit_and_send", editedBody, trackOpens }
              : { action: "send", trackOpens }
          ),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        thread?: InboxThread;
        delivery?: { sent: boolean; mode: string; error?: string };
        error?: string;
      };
      if (data.thread) replaceThread(data.thread);

      if (res.ok && data.delivery?.sent) {
        showDeliveryToast(
          data.delivery.mode === "gmail_smtp"
            ? "Draft sent via Gmail SMTP"
            : "Draft sent via Mailflare",
          "success"
        );
        return true;
      }

      const reason =
        data.delivery?.error || data.error || "Failed to send AI draft";
      showDeliveryToast(`Failed: ${reason}`, "error");
      return false;
    } catch {
      showDeliveryToast("Network error while sending draft", "error");
      return false;
    } finally {
      setSendingReply(false);
    }
  };

  const handleRejectAiDraft = async (threadId: string) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reject" }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          thread?: InboxThread;
          delivery?: { sent: boolean; mode: string; error?: string };
        };
        if (data.thread) replaceThread(data.thread);
        if (data.delivery) {
          showDeliveryToast(
            data.delivery.sent
              ? "Dispatched via Mailflare"
              : data.delivery.error ?? "Saved locally"
          );
        }
      }
    } catch {
      // Fallback ignored
    }
  };

  const handleGenerateAiDraft = async (threadId: string) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "generate" }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          thread?: InboxThread;
          delivery?: { sent: boolean; mode: string; error?: string };
        };
        if (data.thread) replaceThread(data.thread);
        if (data.delivery) {
          showDeliveryToast(
            data.delivery.sent
              ? "Dispatched via Mailflare"
              : data.delivery.error ?? "Saved locally"
          );
        }
      }
    } catch {
      // Fallback ignored
    }
  };

  const handleAddMeeting = async (
    threadId: string,
    meeting: Omit<InboxMeeting, "id">
  ) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/meetings`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(meeting),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          thread?: InboxThread;
          delivery?: { sent: boolean; mode: string; error?: string };
        };
        if (data.thread) replaceThread(data.thread);
        if (data.delivery) {
          showDeliveryToast(
            data.delivery.sent
              ? "Dispatched via Mailflare"
              : data.delivery.error ?? "Saved locally"
          );
        }
      }
    } catch {
      // Fallback ignored
    }
  };

  const handleSaveExtractedContact = async (
    threadId: string,
    contactId: string
  ) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/contacts`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contactId }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          thread?: InboxThread;
          delivery?: { sent: boolean; mode: string; error?: string };
        };
        if (data.thread) replaceThread(data.thread);
        if (data.delivery) {
          showDeliveryToast(
            data.delivery.sent
              ? "Dispatched via Mailflare"
              : data.delivery.error ?? "Saved locally"
          );
        }
      }
    } catch {
      // Fallback ignored
    }
  };

  const handleAddNote = async (threadId: string, text: string) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/notes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          thread?: InboxThread;
          delivery?: { sent: boolean; mode: string; error?: string };
        };
        if (data.thread) replaceThread(data.thread);
        if (data.delivery) {
          showDeliveryToast(
            data.delivery.sent
              ? "Dispatched via Mailflare"
              : data.delivery.error ?? "Saved locally"
          );
        }
      }
    } catch {
      // Fallback ignored
    }
  };

  const handleChangeLeadCampaign = async (
    threadId: string,
    campaign: string
  ) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ campaign }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
        showDeliveryToast(`Campaign updated to ${campaign}`, "success");
      }
    } catch {
      // Fallback ignored
    }
  };

  const handleChangeLeadStage = async (threadId: string, stage: string) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stage }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
        showDeliveryToast(`Stage updated to ${stage}`, "success");
      }
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-[1540px] flex-col pl-16 pr-3 pb-3 sm:pl-20 sm:pr-5">
      {/* Compact Top Filter Bar */}
      <div
        ref={filterBarRef}
        className="mb-2.5 flex shrink-0 flex-wrap items-center gap-2.5"
      >
        {/* Mailbox Selector Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setMailboxOpen((p) => !p);
              setCampaignOpen(false);
              setTagOpen(false);
            }}
            aria-expanded={mailboxOpen}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-1.5 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45"
          >
            <Mail className="h-3.5 w-3.5 text-[#9bd9b2]" />
            <span>{mailboxFilter}</span>
            <span className="rounded-full bg-[#1a2422] px-1.5 py-0.5 font-mono text-[10px] text-[#9bd9b2]">
              {mailboxScoped.length}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8b9892] transition-transform ${
                mailboxOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {mailboxOpen && (
            <div className="absolute left-0 z-30 mt-1.5 w-72 rounded-xl border border-[#9bd9b2]/18 bg-[#111717]/98 p-1.5 shadow-2xl backdrop-blur-xl">
              {mailboxOptions.map((mb) => {
                const dom = mb !== "All mailboxes" ? mb.split("@")[1] : "";
                const domRules = dom ? domainCampaignRules[dom] : undefined;
                const count =
                  mb === "All mailboxes"
                    ? threads.length
                    : threads.filter((t) => {
                        if (t.mailbox !== mb) return false;
                        if (
                          Array.isArray(domRules) &&
                          domRules.length > 0 &&
                          !domRules.includes(t.campaign)
                        ) {
                          return false;
                        }
                        return true;
                      }).length;
                const selected = mailboxFilter === mb;
                return (
                  <button
                    key={mb}
                    type="button"
                    onClick={() => {
                      setMailboxFilter(mb);
                      setCampaignFilter("All campaigns");
                      setMailboxOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      selected
                        ? "bg-[#2a4c3c]/60 text-[#bcff01]"
                        : "text-[#cdd7d3] hover:bg-[#1a2221]"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium">{mb}</p>
                      {domRules && domRules.length > 0 && (
                        <p className="truncate text-[10px] text-[#7c8c86]">
                          {domRules.join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] opacity-85">
                      {count}
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Campaign Selector Dropdown (automatically scoped to active mailbox domain) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setCampaignOpen((p) => !p);
              setMailboxOpen(false);
              setTagOpen(false);
            }}
            aria-expanded={campaignOpen}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-1.5 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45"
          >
            <Megaphone className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span>{campaignFilter}</span>
            <span className="rounded-full bg-[#1a2422] px-1.5 py-0.5 font-mono text-[10px] text-[#7dd3fc]">
              {campaignScoped.length}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8b9892] transition-transform ${
                campaignOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {campaignOpen && (
            <div className="absolute left-0 z-30 mt-1.5 w-60 rounded-xl border border-[#9bd9b2]/18 bg-[#111717]/98 p-1.5 shadow-2xl backdrop-blur-xl">
              {campaignOptions.map((camp) => {
                const count =
                  camp === "All campaigns"
                    ? mailboxScoped.length
                    : mailboxScoped.filter((t) => t.campaign === camp).length;
                const selected = campaignFilter === camp;
                return (
                  <button
                    key={camp}
                    type="button"
                    onClick={() => {
                      setCampaignFilter(camp);
                      setCampaignOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      selected
                        ? "bg-[#2a4c3c]/60 text-[#bcff01]"
                        : "text-[#cdd7d3] hover:bg-[#1a2221]"
                    }`}
                  >
                    <span className="truncate">{camp}</span>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] opacity-85">
                      {count}
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Tag / Reply Category Selector Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setTagOpen((p) => !p);
              setMailboxOpen(false);
              setCampaignOpen(false);
            }}
            aria-expanded={tagOpen}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-1.5 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45"
          >
            {activeTagMeta.dotColor ? (
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeTagMeta.dotColor }}
              />
            ) : (
              <Tag className="h-3.5 w-3.5 text-[#bcff01]" />
            )}
            <span>
              {tagFilter === "All" ? "All replies" : activeTagMeta.label}
            </span>
            <span className="rounded-full bg-[#1a2422] px-1.5 py-0.5 font-mono text-[10px] text-[#9bd9b2]">
              {activeTagCount}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8b9892] transition-transform ${
                tagOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {tagOpen && (
            <div className="absolute left-0 z-30 mt-1.5 w-52 rounded-xl border border-[#9bd9b2]/18 bg-[#111717]/98 p-1.5 shadow-2xl backdrop-blur-xl">
              {INBOX_TAG_FILTERS.map((tag) => {
                const count =
                  tag.id === "All"
                    ? campaignScoped.length
                    : campaignScoped.filter((t) => t.tag === tag.id).length;
                const selected = tagFilter === tag.id;
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => {
                      setTagFilter(tag.id);
                      setTagOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      selected
                        ? "bg-[#2a4c3c]/60 text-[#bcff01]"
                        : "text-[#cdd7d3] hover:bg-[#1a2221]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {tag.dotColor ? (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: tag.dotColor }}
                        />
                      ) : (
                        <Tag className="h-3 w-3 text-[#9bd9b2]" />
                      )}
                      <span>
                        {tag.id === "All" ? "All replies" : tag.label}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[10px] opacity-85">
                      {count}
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {activeDomainAllowedCampaigns && activeDomainAllowedCampaigns.length > 0 && (
          <span className="rounded-lg border border-[#38bdf8]/25 bg-[#10202b] px-2.5 py-1 font-mono text-[10.5px] text-[#7dd3fc]">
            {activeDomain}: {activeDomainAllowedCampaigns.join(", ")}
          </span>
        )}

        {deliveryToast && (
          <span
            role="status"
            aria-live="polite"
            className={`ml-auto inline-flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] ${
              deliveryToast.tone === "error"
                ? "border-rose-400/45 bg-[#2a131a] text-rose-200"
                : deliveryToast.tone === "success"
                  ? "border-[#bcff01]/40 bg-[#192b1e] text-[#bcff01]"
                  : "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]"
            }`}
          >
            {deliveryToast.tone === "error" && (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            )}
            <span>{deliveryToast.text}</span>
            {deliveryToast.text.includes("App Password") && (
              <button
                type="button"
                onClick={() => router.push("/mailboxes")}
                className="cursor-pointer rounded border border-amber-300/45 bg-[#2a2112] px-2 py-0.5 font-sans text-[10px] font-semibold text-[#fde68a] hover:bg-amber-400 hover:text-[#050908]"
              >
                Add in Mailboxes →
              </button>
            )}
          </span>
        )}
      </div>

      {/* 3-Pane Workspace */}
      {loading ? (
        <div className="flex-1 overflow-y-auto">
          <SectionSkeleton cards={3} rows={6} />
        </div>
      ) : (
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 lg:grid-cols-12">
        <ConversationListPane
          threads={filteredThreads}
          selectedId={activeThread?.id ?? ""}
          unreadOnly={unreadOnly}
          openFilter={openFilter}
          onToggleUnreadOnly={() => setUnreadOnly((p) => !p)}
          onCycleOpenFilter={() =>
            setOpenFilter((prev) =>
              prev === "all"
                ? "opened"
                : prev === "opened"
                  ? "unopened"
                  : "all"
            )
          }
          onSelectThread={handleSelectThread}
        />

        {activeThread ? (
          <>
            <ThreadViewPane
              thread={activeThread}
              sendingReply={sendingReply}
              retryingMessageId={retryingMessageId}
              onSendMessage={handleSendMessage}
              onRetryMessage={handleRetryMessage}
              onSendAiDraft={handleSendAiDraft}
              onRejectAiDraft={handleRejectAiDraft}
              onGenerateAiDraft={handleGenerateAiDraft}
              onAddMeeting={handleAddMeeting}
              onAddNote={handleAddNote}
              showLeadDetails={showLeadDetails}
              onToggleLeadDetails={() => setShowLeadDetails((p) => !p)}
            />

            {showLeadDetails && (
              <LeadDetailsPane
                thread={activeThread}
                availableCampaigns={availableCampaigns}
                onChangeCampaign={handleChangeLeadCampaign}
                onChangeStage={handleChangeLeadStage}
                onSaveExtractedContact={handleSaveExtractedContact}
                onAddNote={handleAddNote}
              />
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#111717]/90 p-8 text-center lg:col-span-8 xl:col-span-9">
            <Mail className="h-9 w-9 text-[#4d9472]" strokeWidth={1.6} />
            <h2 className="mt-3 text-sm font-semibold text-white">
              No conversations in Inbox yet
            </h2>
            <p className="mt-1 max-w-md text-xs text-[#8b9892]">
              Import your RoomBridge Hostels (`roombridge.site`) or Software
              Services (`devsohail.tech`) leads, or adjust mailbox/campaign
              filters above.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => router.push("/leads")}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01]"
              >
                Import / Manage Leads
              </button>
              <button
                type="button"
                onClick={() => router.push("/mailboxes")}
                className="rounded-xl border border-white/[0.1] bg-[#171f1e] px-4 py-2 text-xs font-medium text-[#cdd7d3] hover:border-[#bcff01]/40 hover:text-white"
              >
                Configure Mailflare Domains
              </button>
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
