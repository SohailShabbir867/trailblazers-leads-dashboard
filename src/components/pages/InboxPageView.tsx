"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, ChevronDown, Tag, Check } from "lucide-react";
import {
  INITIAL_INBOX_THREADS,
  INBOX_MAILBOX_FILTERS,
  INBOX_TAG_FILTERS,
  type MailboxFilter,
} from "@/config/inbox";
import type { InboxMeeting, InboxTag, InboxThread } from "@/types";
import { ConversationListPane } from "@/components/inbox/ConversationListPane";
import { ThreadViewPane } from "@/components/inbox/ThreadViewPane";
import { LeadDetailsPane } from "@/components/inbox/LeadDetailsPane";
import { useWorkspace } from "@/components/layout/WorkspaceContext";

export function InboxPageView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedThreadId = searchParams.get("threadId");
  const { setInboxUnreadCount } = useWorkspace();
  const [threads, setThreads] = useState<InboxThread[]>(INITIAL_INBOX_THREADS);
  const [mailboxFilter, setMailboxFilter] =
    useState<MailboxFilter>("All mailboxes");
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [tagFilter, setTagFilter] = useState<"All" | InboxTag>("All");
  const [tagOpen, setTagOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showLeadDetails, setShowLeadDetails] = useState(true);
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    () => requestedThreadId ?? INITIAL_INBOX_THREADS[0]?.id ?? ""
  );

  const filterBarRef = useRef<HTMLDivElement>(null);

  // Sync threads from backend API on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/inbox", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { threads?: InboxThread[]; unreadCount?: number } | null) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.threads)) {
          setThreads(data.threads);
          setInboxUnreadCount(
            data.threads.filter((t) => t.unread).length
          );
        }
      })
      .catch(() => {
        // Keep initial fallback threads if offline
      });
    return () => {
      cancelled = true;
    };
  }, [setInboxUnreadCount]);

  // Keep global sidebar badge in sync whenever threads update
  useEffect(() => {
    setInboxUnreadCount(threads.filter((t) => t.unread).length);
  }, [threads, setInboxUnreadCount]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        filterBarRef.current &&
        !filterBarRef.current.contains(e.target as Node)
      ) {
        setMailboxOpen(false);
        setTagOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const mailboxScoped = useMemo(() => {
    if (mailboxFilter === "All mailboxes") return threads;
    return threads.filter((t) => t.mailbox === mailboxFilter);
  }, [threads, mailboxFilter]);

  const filteredThreads = useMemo(() => {
    return mailboxScoped.filter((t) => {
      if (tagFilter !== "All" && t.tag !== tagFilter) return false;
      if (unreadOnly && !t.unread) return false;
      return true;
    });
  }, [mailboxScoped, tagFilter, unreadOnly]);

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
      ? mailboxScoped.length
      : mailboxScoped.filter((t) => t.tag === tagFilter).length;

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

  const handleSendMessage = async (threadId: string, body: string) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: body }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
      }
    } catch {
      // Fallback error ignored in UI
    }
  };

  const handleSendAiDraft = async (threadId: string, editedBody?: string) => {
    try {
      const res = await fetch(
        `/api/inbox/${encodeURIComponent(threadId)}/draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editedBody
              ? { action: "edit_and_send", editedBody }
              : { action: "send" }
          ),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
      }
    } catch {
      // Fallback ignored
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
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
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
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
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
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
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
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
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
        const data = (await res.json()) as { thread?: InboxThread };
        if (data.thread) replaceThread(data.thread);
      }
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col px-4 pb-3 sm:px-5">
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
            <div className="absolute left-0 z-30 mt-1.5 w-56 rounded-xl border border-[#9bd9b2]/18 bg-[#111717]/98 p-1.5 shadow-2xl backdrop-blur-xl">
              {INBOX_MAILBOX_FILTERS.map((mb) => {
                const count =
                  mb === "All mailboxes"
                    ? threads.length
                    : threads.filter((t) => t.mailbox === mb).length;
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

        {/* Tag / Reply Category Selector Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setTagOpen((p) => !p);
              setMailboxOpen(false);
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
                    ? mailboxScoped.length
                    : mailboxScoped.filter((t) => t.tag === tag.id).length;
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
      </div>

      {/* 3-Pane Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 lg:grid-cols-12">
        <ConversationListPane
          threads={filteredThreads}
          selectedId={activeThread?.id ?? ""}
          unreadOnly={unreadOnly}
          onToggleUnreadOnly={() => setUnreadOnly((p) => !p)}
          onSelectThread={handleSelectThread}
        />

        {activeThread && (
          <>
            <ThreadViewPane
              thread={activeThread}
              onSendMessage={handleSendMessage}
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
                onSaveExtractedContact={handleSaveExtractedContact}
                onAddNote={handleAddNote}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
