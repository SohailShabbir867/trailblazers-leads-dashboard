"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  FileText,
  Paperclip,
  Sparkles,
  CornerUpLeft,
  CalendarPlus,
  Ban,
  Link2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { InboxMeeting, InboxThread } from "@/types";
import { BookMeetingPopover } from "./BookMeetingPopover";

interface ThreadViewPaneProps {
  thread: InboxThread;
  onSendMessage: (threadId: string, body: string) => void;
  onSendAiDraft: (threadId: string, editedBody?: string) => void;
  onRejectAiDraft: (threadId: string) => void;
  onGenerateAiDraft: (threadId: string) => void;
  onAddMeeting: (
    threadId: string,
    meeting: Omit<InboxMeeting, "id">
  ) => void;
  onAddNote: (threadId: string, text: string) => void;
  showLeadDetails: boolean;
  onToggleLeadDetails: () => void;
}

type ComposerMode = "reply" | "note" | "aiDraft";

export function ThreadViewPane({
  thread,
  onSendMessage,
  onSendAiDraft,
  onRejectAiDraft,
  onGenerateAiDraft,
  onAddMeeting,
  onAddNote,
  showLeadDetails,
  onToggleLeadDetails,
}: ThreadViewPaneProps) {
  const [composerMode, setComposerMode] = useState<ComposerMode>("reply");
  const [composerText, setComposerText] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Collapsed by default: messages only reveal full email body when clicked
  const [expandedMessageIds, setExpandedMessageIds] = useState<
    Record<string, boolean>
  >({});

  // AI Draft editing state (inside bottom AI Draft tab)
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [draftEditValue, setDraftEditValue] = useState("");

  // Book Meeting Calendar popover
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const isEditingCurrentDraft =
    thread.aiDraft !== null && editingDraftId === thread.aiDraft.id;

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => setFeedbackBanner(null), 2600);
  };

  const toggleMessageExpanded = (messageId: string) => {
    setExpandedMessageIds((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(thread.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed) return;

    if (composerMode === "reply") {
      if (thread.suppressed) return;
      onSendMessage(thread.id, trimmed);
      showToast(`Sent from ${thread.mailbox}`);
    } else if (composerMode === "note") {
      onAddNote(thread.id, trimmed);
      showToast("Internal note saved");
    }
    setComposerText("");
  };

  return (
    <section
      aria-label="Conversation thread"
      className={`relative flex min-h-0 flex-col rounded-xl border border-white/[0.06] bg-[#111717]/92 lg:col-span-8 ${
        showLeadDetails ? "xl:col-span-6" : "xl:col-span-9"
      }`}
    >
      {/* Small Edge Arrow Toggler (mirrors Image 5 divider arrow to hide/show Lead Details) */}
      <button
        type="button"
        onClick={onToggleLeadDetails}
        aria-expanded={showLeadDetails}
        aria-label={showLeadDetails ? "Hide Lead Details" : "Show Lead Details"}
        title={showLeadDetails ? "Hide Lead Details" : "Show Lead Details"}
        className="absolute top-1/2 -right-3 z-30 hidden h-10 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-[#9bd9b2]/25 bg-[#111717] text-[#9bd9b2] shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-all hover:scale-105 hover:border-[#bcff01]/70 hover:text-[#bcff01] xl:flex"
      >
        {showLeadDetails ? (
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.3} />
        ) : (
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.3} />
        )}
      </button>

      {/* Thread Header (clean: Lead identity + Book Meeting only) */}
      <div className="relative flex shrink-0 items-center justify-between gap-2 rounded-t-xl border-b border-white/[0.06] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${thread.avatarTone}`}
          >
            {thread.initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[13.5px] font-semibold text-[#eef2f0]">
                {thread.leadName}
              </h2>
              {thread.verified && (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[#46ec56]"
                  aria-label="Verified email"
                />
              )}
              {feedbackBanner && (
                <span className="ml-1 hidden rounded-full bg-[#2a4c3c]/75 px-2 py-0.5 font-mono text-[10px] text-[#d6feb8] md:inline">
                  {feedbackBanner}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8b9892]">
              <span className="truncate">{thread.email}</span>
              <button
                type="button"
                onClick={handleCopyEmail}
                title="Copy email address"
                className="rounded p-0.5 text-[#75847e] transition-colors hover:text-[#bcff01]"
              >
                {copiedEmail ? (
                  <Check className="h-3 w-3 text-[#bcff01]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
              <span className="hidden text-[#5c6b65] xl:inline">·</span>
              <span className="hidden truncate font-mono text-[10px] text-[#9bd9b2] xl:inline">
                {thread.mailbox}
              </span>
            </div>
          </div>
        </div>

        {/* Book Meeting Button (no clock or Hide Details button here) */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setCalendarOpen((p) => !p)}
            aria-expanded={calendarOpen}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
              calendarOpen
                ? "border-[#bcff01]/55 bg-[#2a4c3c]/60 text-[#bcff01]"
                : "border-white/[0.08] bg-[#161e1d] text-[#d6e2dc] hover:border-[#bcff01]/45 hover:text-white"
            }`}
          >
            <CalendarPlus className="h-3.5 w-3.5 text-[#bcff01]" />
            <span>Book Meeting</span>
          </button>

          {calendarOpen && (
            <BookMeetingPopover
              company={thread.company}
              onCancel={() => setCalendarOpen(false)}
              onConfirm={(meeting) => {
                onAddMeeting(thread.id, meeting);
                setCalendarOpen(false);
                showToast(`Booked: ${meeting.when}`);
              }}
            />
          )}
        </div>
      </div>

      {/* Messages Area (Left = Received, Right = Sent; Collapsed until clicked) */}
      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-3 sm:px-5">
        {thread.suppressed && (
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            <Ban className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              This address is on the <strong>suppression list</strong>. Outbound
              replies and follow-ups are blocked.
            </span>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {thread.messages.map((msg) => {
            const isOutbound = msg.direction === "outbound";
            const isExpanded = Boolean(expandedMessageIds[msg.id]);

            return (
              <div
                key={msg.id}
                className={`flex w-full ${
                  isOutbound ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`w-full max-w-[84%] rounded-xl border transition-colors ${
                    isOutbound
                      ? "border-[#9bd9b2]/20 bg-[#141f1b]/90 hover:border-[#bcff01]/35"
                      : "border-white/[0.08] bg-[#161d1d]/95 hover:border-[#9bd9b2]/25"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleMessageExpanded(msg.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isOutbound ? (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#bcff01]/45 bg-[#0a120d] text-[10px] font-black text-[#bcff01]">
                          DS
                        </div>
                      ) : (
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${thread.avatarTone}`}
                        >
                          {thread.initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-[#eef2f0]">
                            {msg.senderName}
                          </span>
                          <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] text-[#8b9892]">
                            {isOutbound ? "Sent" : "Received"}
                          </span>
                          {msg.attachment && !isExpanded && (
                            <Paperclip className="h-3 w-3 text-[#9bd9b2]" />
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[10.5px] text-[#7c8c86]">
                          {isOutbound
                            ? `to ${thread.email}`
                            : msg.senderEmail}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-[10.5px] text-[#75847e]">
                        {msg.time}
                      </span>
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white/[0.04] text-[#9bd9b2]">
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-white/[0.06] px-3.5 pt-2.5 pb-3">
                      <p className="text-[12.5px] leading-relaxed whitespace-pre-line text-[#d6e2dc]">
                        {msg.body}
                      </p>
                      {msg.attachment && (
                        <div className="mt-2.5">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0d1211] px-2.5 py-1 text-[11px] text-[#cdd7d3]">
                            <Paperclip className="h-3 w-3 text-[#9bd9b2]" />
                            <span>{msg.attachment.name}</span>
                            <span className="text-[#75847e]">
                              · {msg.attachment.size}
                            </span>
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Composer (Reply | Note | AI Draft — no Log Activity) */}
      <div className="shrink-0 rounded-b-xl border-t border-white/[0.06] bg-[#0e1312]/90 px-4 py-3 sm:px-5">
        <div className="mb-2.5 flex items-center gap-4 border-b border-white/[0.05] pb-2 text-xs">
          <button
            type="button"
            onClick={() => setComposerMode("reply")}
            className={`flex items-center gap-1.5 font-medium transition-colors ${
              composerMode === "reply"
                ? "text-[#bcff01]"
                : "text-[#8b9892] hover:text-[#eef2f0]"
            }`}
          >
            <CornerUpLeft className="h-3.5 w-3.5" />
            <span>Reply</span>
          </button>

          <button
            type="button"
            onClick={() => setComposerMode("note")}
            className={`flex items-center gap-1.5 font-medium transition-colors ${
              composerMode === "note"
                ? "text-[#bcff01]"
                : "text-[#8b9892] hover:text-[#eef2f0]"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Note</span>
          </button>

          <button
            type="button"
            onClick={() => setComposerMode("aiDraft")}
            className={`flex items-center gap-1.5 font-medium transition-colors ${
              composerMode === "aiDraft"
                ? "text-[#c4b5fd]"
                : "text-[#8b9892] hover:text-[#c4b5fd]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Draft</span>
            {thread.aiDraft && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#a78bfa]" />
            )}
          </button>
        </div>

        {composerMode === "aiDraft" ? (
          thread.aiDraft ? (
            <div className="rounded-xl border border-dashed border-[#a78bfa]/45 bg-gradient-to-r from-[#1a162b]/90 via-[#151a24]/90 to-[#111917]/90 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[#a78bfa]" />
                  <span className="text-xs font-semibold text-[#c4b5fd]">
                    AI Draft
                  </span>
                  <span className="rounded-full border border-[#4d9472]/40 bg-[#2a4c3c]/50 px-2 py-0.5 font-mono text-[10px] font-medium text-[#9bd9b2]">
                    Ready to send
                  </span>
                </div>

                {!isEditingCurrentDraft && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={thread.suppressed}
                      onClick={() => {
                        onSendAiDraft(thread.id);
                        setComposerMode("reply");
                        showToast(`AI draft sent via ${thread.mailbox}`);
                      }}
                      className="rounded-lg bg-[#d6feb8] px-3 py-1 text-[11px] font-semibold text-[#050908] transition-colors hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Send
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDraftId(thread.aiDraft!.id);
                        setDraftEditValue(thread.aiDraft!.body);
                      }}
                      className="rounded-lg border border-white/[0.1] bg-[#161e1d] px-2.5 py-1 text-[11px] font-medium text-[#cdd7d3] transition-colors hover:border-white/25 hover:text-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRejectAiDraft(thread.id);
                        showToast("AI draft rejected & deleted");
                      }}
                      className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 transition-colors hover:bg-rose-500/20"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>

              {isEditingCurrentDraft ? (
                <div className="mt-2.5 flex flex-col gap-2">
                  <textarea
                    id="ai-draft-editor"
                    name="aiDraftBody"
                    value={draftEditValue}
                    onChange={(e) => setDraftEditValue(e.target.value)}
                    rows={3}
                    className="w-full resize-none rounded-lg border border-[#a78bfa]/40 bg-[#0c1015] p-2.5 text-xs leading-relaxed text-[#eef2f0] focus:border-[#bcff01]/60 focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingDraftId(null)}
                      className="rounded-lg px-2.5 py-1 text-[11px] text-[#8b9892] hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={thread.suppressed}
                      onClick={() => {
                        onSendAiDraft(thread.id, draftEditValue.trim());
                        setEditingDraftId(null);
                        setComposerMode("reply");
                        showToast("Edited draft sent");
                      }}
                      className="rounded-lg bg-[#d6feb8] px-3 py-1 text-[11px] font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-40"
                    >
                      Save &amp; Send
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-[#cbd5e1]">
                  {thread.aiDraft.body}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-dashed border-white/[0.08] bg-[#0b100f] px-3.5 py-3">
              <span className="text-xs text-[#7c8c86]">
                {thread.suppressed
                  ? "AI drafts disabled — address is suppressed."
                  : "No pending AI draft for this conversation."}
              </span>
              {!thread.suppressed && (
                <button
                  type="button"
                  onClick={() => onGenerateAiDraft(thread.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#a78bfa]/35 bg-[#1b172c] px-3 py-1.5 text-[11px] font-medium text-[#c4b5fd] transition-colors hover:border-[#a78bfa]/65 hover:text-white"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Generate AI Draft</span>
                </button>
              )}
            </div>
          )
        ) : (
          <form onSubmit={handleComposerSubmit}>
            <textarea
              id="inbox-composer"
              name="composer"
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              disabled={composerMode === "reply" && thread.suppressed}
              rows={2}
              placeholder={
                composerMode === "reply"
                  ? thread.suppressed
                    ? "Sending disabled — lead is suppressed"
                    : `Type your reply from ${thread.mailbox}...`
                  : "Add a private team note..."
              }
              className="w-full resize-none rounded-xl border border-white/[0.07] bg-[#090d0c] px-3 py-2 text-xs text-[#eef2f0] placeholder:text-[#66756f] focus:border-[#bcff01]/45 focus:outline-none disabled:opacity-50"
            />

            <div className="mt-2.5 flex items-center justify-between gap-2">
              {composerMode === "reply" ? (
                <button
                  type="button"
                  onClick={() =>
                    setComposerText((prev) =>
                      prev
                        ? `${prev}\nBook a quick call here: cal.com/devsohail/discovery`
                        : "Book a quick call here: cal.com/devsohail/discovery"
                    )
                  }
                  title="Insert Cal.com booking link"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-[#161e1d] px-2 py-1 text-[11px] text-[#9bd9b2] transition-colors hover:border-[#bcff01]/40 hover:text-white"
                >
                  <Link2 className="h-3 w-3" />
                  <span className="hidden sm:inline">Booking link</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#75847e]">
                  Visible only to lead owner &amp; Super Admin
                </span>
              )}

              <button
                type="submit"
                disabled={
                  !composerText.trim() ||
                  (composerMode === "reply" && thread.suppressed)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d6feb8] px-3.5 py-1.5 text-xs font-semibold text-[#050908] shadow-[0_0_16px_rgba(188,255,1,0.18)] transition-all hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>
                  {composerMode === "reply" ? "Send Reply" : "Save Note"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
