"use client";

import React from "react";
import { Eye, EyeOff, ListFilter } from "lucide-react";
import type { InboxThread } from "@/types";
import { INBOX_TAG_STYLE } from "./tagStyles";
import { formatOpenTimestamp, getThreadOpenSummary } from "./openTracking";

export type OpenStatusFilter = "all" | "opened" | "unopened";

interface ConversationListPaneProps {
  threads: InboxThread[];
  selectedId: string;
  unreadOnly: boolean;
  openFilter: OpenStatusFilter;
  onToggleUnreadOnly: () => void;
  onCycleOpenFilter: () => void;
  onSelectThread: (id: string) => void;
}

export function ConversationListPane({
  threads,
  selectedId,
  unreadOnly,
  openFilter,
  onToggleUnreadOnly,
  onCycleOpenFilter,
  onSelectThread,
}: ConversationListPaneProps) {
  return (
    <section
      aria-label="Conversations"
      className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#111717]/92 lg:col-span-4 xl:col-span-3"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[13.5px] font-semibold text-[#eef2f0]">
            Conversations
          </h2>
          <span className="font-mono text-[11px] text-[#75847e]">
            {threads.length} {threads.length === 1 ? "result" : "results"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCycleOpenFilter}
            title={
              openFilter === "opened"
                ? "Showing opened emails (click for unopened)"
                : openFilter === "unopened"
                  ? "Showing unopened sent emails (click for all)"
                  : "Filter by email open status"
            }
            aria-pressed={openFilter !== "all"}
            className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
              openFilter === "opened"
                ? "border-[#38bdf8]/45 bg-[#10202b] text-[#7dd3fc]"
                : openFilter === "unopened"
                  ? "border-amber-400/40 bg-[#2a2112] text-[#fde68a]"
                  : "border-white/[0.07] bg-[#161e1d] text-[#8b9892] hover:text-[#eef2f0]"
            }`}
          >
            {openFilter === "unopened" ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            {openFilter === "opened" && <span>Opened</span>}
            {openFilter === "unopened" && <span>Unopened</span>}
          </button>

          <button
            type="button"
            onClick={onToggleUnreadOnly}
            title={unreadOnly ? "Showing unread only" : "Filter unread only"}
            aria-pressed={unreadOnly}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
              unreadOnly
                ? "border-[#bcff01]/45 bg-[#2a4c3c]/55 text-[#bcff01]"
                : "border-white/[0.07] bg-[#161e1d] text-[#8b9892] hover:text-[#eef2f0]"
            }`}
          >
            <ListFilter className="h-3.5 w-3.5" />
            {unreadOnly && <span>Unread</span>}
          </button>
        </div>
      </div>

      {/* Scrollable Thread List */}
      <div className="flex-1 divide-y divide-white/[0.05] overflow-y-auto">
        {threads.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-4 text-center">
            <p className="text-xs font-medium text-[#cdd7d3]">
              No matching conversations
            </p>
            <p className="mt-1 text-[11px] text-[#75847e]">
              Try clearing the tag, mailbox, or unread filter.
            </p>
          </div>
        ) : (
          threads.map((thread) => {
            const isSelected = thread.id === selectedId;
            const lastMsg = thread.messages[thread.messages.length - 1];
            const tagStyle = INBOX_TAG_STYLE[thread.tag];
            const openSummary = getThreadOpenSummary(thread);

            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => onSelectThread(thread.id)}
                className={`relative flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                  isSelected
                    ? "bg-gradient-to-r from-[#2a4c3c]/50 via-[#192822]/45 to-transparent"
                    : "hover:bg-white/[0.025]"
                }`}
              >
                {isSelected && (
                  <span className="absolute top-0 bottom-0 left-0 w-[3px] rounded-r-full bg-[#bcff01]" />
                )}

                {/* Avatar */}
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${thread.avatarTone}`}
                >
                  {thread.initials}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-semibold text-[#eef2f0]">
                      {thread.leadName}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-[10.5px] text-[#75847e]">
                        {thread.time}
                      </span>
                      {thread.unread && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: tagStyle.dot }}
                        />
                      )}
                    </div>
                  </div>

                  <p className="mt-0.5 truncate text-[12px] font-medium text-[#cdd7d3]">
                    {thread.subject}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] text-[#7c8c86]">
                      {lastMsg?.body ?? ""}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      {openSummary.sentCount > 0 &&
                        (openSummary.hasOpened ? (
                          <span
                            title={
                              openSummary.lastOpenedAt
                                ? `Opened ${openSummary.totalOpens}× · Last: ${formatOpenTimestamp(openSummary.lastOpenedAt)}${openSummary.proxyOnly ? " (Mail privacy proxy)" : ""}`
                                : `Opened ${openSummary.totalOpens}×`
                            }
                            className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                              openSummary.proxyOnly
                                ? "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]"
                                : "border-[#bcff01]/35 bg-[#17281d] text-[#c1ed38]"
                            }`}
                          >
                            <Eye className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>
                              {openSummary.totalOpens > 1
                                ? `Opened ${openSummary.totalOpens}×`
                                : "Opened"}
                            </span>
                          </span>
                        ) : (
                          <span
                            title="Sent email not opened yet"
                            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#161e1d] px-1.5 py-0.5 font-mono text-[9.5px] text-[#8b9892]"
                          >
                            <EyeOff className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Unopened</span>
                          </span>
                        ))}
                      <span
                        className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${tagStyle.badge}`}
                      >
                        {thread.tag}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
