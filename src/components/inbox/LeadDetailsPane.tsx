"use client";

import React, { useState } from "react";
import {
  User,
  Megaphone,
  Building2,
  Tag,
  Globe,
  Mail,
  Phone,
  Activity,
  FileText,
  Plus,
  Check,
  Sparkles,
  ShieldCheck,
  Send,
  Calendar,
  ExternalLink,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";
import type { InboxThread } from "@/types";
import { INBOX_TAG_STYLE } from "./tagStyles";
import { formatOpenTimestamp, getThreadOpenSummary } from "./openTracking";

function normalizeExternalUrl(raw?: string): string | null {
  const val = raw?.trim();
  if (!val || val === "—") return null;
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
}

interface LeadDetailsPaneProps {
  thread: InboxThread;
  availableCampaigns?: string[];
  onChangeCampaign?: (threadId: string, campaign: string) => void;
  onChangeStage?: (threadId: string, stage: string) => void;
  onSaveExtractedContact: (threadId: string, contactId: string) => void;
  onAddNote: (threadId: string, noteText: string) => void;
}

const LEAD_STAGES = [
  "New",
  "Review",
  "Contacted",
  "Qualified",
  "Meeting",
  "Won",
];

export function LeadDetailsPane({
  thread,
  availableCampaigns = ["RoomBridge Hostels", "Software Services"],
  onChangeCampaign,
  onChangeStage,
  onSaveExtractedContact,
  onAddNote,
}: LeadDetailsPaneProps) {
  const [addingNote, setAddingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [campaignMenuOpen, setCampaignMenuOpen] = useState(false);

  const tagStyle = INBOX_TAG_STYLE[thread.tag];
  const openSummary = getThreadOpenSummary(thread);
  const unsavedContacts = thread.extractedContacts.filter((c) => !c.saved);
  const websiteUrl = normalizeExternalUrl(thread.website);
  const linkedinUrl = normalizeExternalUrl(thread.linkedin);
  const hasPhone = Boolean(thread.phone?.trim() && thread.phone.trim() !== "—");
  const phoneHref = hasPhone
    ? `tel:${thread.phone.replace(/[^\d+]/g, "")}`
    : null;

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    onAddNote(thread.id, trimmed);
    setNoteDraft("");
    setAddingNote(false);
  };

  return (
    <aside
      aria-label="Lead Details"
      className="flex min-h-0 flex-col overflow-y-auto rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 lg:col-span-12 xl:col-span-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
        <div className="flex items-center gap-2 text-[#eef2f0]">
          <User className="h-4 w-4 text-[#8b9892]" strokeWidth={1.8} />
          <h2 className="text-[13.5px] font-semibold">Lead Details</h2>
        </div>
        <span className="rounded-full border border-[#9bd9b2]/15 bg-[#161e1d] px-2 py-0.5 font-mono text-[10px] text-[#9bd9b2]">
          Fit {thread.fitScore}/100
        </span>
      </div>

      {/* Identity Row */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${thread.avatarTone}`}
          >
            {thread.initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#eef2f0]">
              {thread.leadName}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#7c8c86]">
              <ShieldCheck className="h-3 w-3 text-[#4d9472]" />
              <span>Owner: {thread.owner}</span>
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${tagStyle.badge}`}
        >
          {thread.tag}
        </span>
      </div>

      {/* Metadata Table */}
      <div className="mt-4 flex flex-col gap-2.5 border-b border-white/[0.06] pb-4 text-xs">
        <div className="relative grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Campaign</span>
          {onChangeCampaign ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setCampaignMenuOpen((p) => !p)}
                className="flex w-full items-center justify-between gap-1.5 rounded-md border border-white/[0.08] bg-[#0b100f] px-2 py-1 text-left text-[#d6e2dc] hover:border-[#bcff01]/40"
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#bcff01]" />
                  <span className="truncate">{thread.campaign}</span>
                </span>
                <ChevronDown className="h-3 w-3 shrink-0 text-[#7c8c86]" />
              </button>
              {campaignMenuOpen && (
                <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                  {availableCampaigns.map((camp) => (
                    <button
                      key={camp}
                      type="button"
                      onClick={() => {
                        onChangeCampaign(thread.id, camp);
                        setCampaignMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs ${
                        thread.campaign === camp
                          ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                          : "text-[#cdd7d3] hover:bg-[#17201e]"
                      }`}
                    >
                      <span className="truncate">{camp}</span>
                      {thread.campaign === camp && (
                        <Check className="h-3 w-3 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <span className="flex items-center gap-1.5 truncate text-[#d6e2dc]">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#75847e]" />
              <span className="truncate">{thread.campaign}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Company</span>
          <span className="flex items-center gap-1.5 truncate text-[#d6e2dc]">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#75847e]" />
            <span className="truncate">{thread.company}</span>
          </span>
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Mailbox</span>
          <a
            href={`mailto:${thread.mailbox}`}
            className="group flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-[#9bd9b2] transition-colors hover:text-[#bcff01] hover:underline"
          >
            <Send className="h-3 w-3 shrink-0 text-[#4d9472]" />
            <span className="truncate">{thread.mailbox}</span>
          </a>
        </div>

        {thread.category && (
          <div className="grid grid-cols-[82px_1fr] items-center gap-2">
            <span className="text-[#75847e]">Category</span>
            <span className="inline-flex w-fit items-center gap-1 rounded-md border border-[#38bdf8]/30 bg-[#10202b] px-2 py-0.5 text-[11px] font-medium text-[#7dd3fc]">
              <Tag className="h-3 w-3 shrink-0" />
              <span className="truncate">{thread.category}</span>
            </span>
          </div>
        )}

        {onChangeStage && (
          <div className="grid grid-cols-[82px_1fr] items-start gap-2">
            <span className="pt-1 text-[#75847e]">Stage</span>
            <div className="flex flex-wrap gap-1">
              {LEAD_STAGES.map((st) => {
                const active = thread.stage === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChangeStage(thread.id, st)}
                    className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                      active
                        ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                        : "border-white/[0.08] bg-[#0b100f] text-[#a7b8b1] hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Need</span>
          <span className="flex items-center gap-1.5 truncate text-[#d6e2dc]">
            <Tag className="h-3.5 w-3.5 shrink-0 text-[#75847e]" />
            <span className="truncate">{thread.need}</span>
          </span>
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Website</span>
          {websiteUrl ? (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-w-0 items-center gap-1.5 truncate text-[#7dd3fc] transition-colors hover:text-[#bcff01] hover:underline"
            >
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#75847e] group-hover:text-[#bcff01]" />
              <span className="truncate">{thread.website}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
            </a>
          ) : (
            <span className="flex items-center gap-1.5 truncate text-[#75847e]">
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#75847e]" />
              <span>—</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">LinkedIn</span>
          {linkedinUrl ? (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-w-0 items-center gap-1.5 truncate text-[#7dd3fc] transition-colors hover:text-[#bcff01] hover:underline"
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] bg-[#75847e]/25 font-mono text-[9px] font-bold text-[#cdd7d3] group-hover:bg-[#2a4c3c] group-hover:text-[#bcff01]">
                in
              </span>
              <span className="truncate">{thread.linkedin}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
            </a>
          ) : (
            <span className="flex items-center gap-1.5 truncate text-[#75847e]">
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] bg-[#75847e]/25 font-mono text-[9px] font-bold text-[#cdd7d3]">
                in
              </span>
              <span>—</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Email</span>
          <a
            href={`mailto:${thread.email}`}
            className="flex min-w-0 items-center gap-1.5 truncate text-[#d6e2dc] transition-colors hover:text-[#bcff01] hover:underline"
          >
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#75847e]" />
            <span className="truncate">{thread.email}</span>
          </a>
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Phone</span>
          {phoneHref ? (
            <a
              href={phoneHref}
              className="flex min-w-0 items-center gap-1.5 truncate text-[#d6e2dc] transition-colors hover:text-[#bcff01] hover:underline"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#4d9472]" />
              <span className="truncate">{thread.phone}</span>
            </a>
          ) : (
            <span className="flex items-center gap-1.5 truncate text-[#75847e]">
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#4d9472]" />
              <span className="truncate">{thread.phone}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-[82px_1fr] items-center gap-2">
          <span className="text-[#75847e]">Stage</span>
          <span className="flex items-center gap-1.5 truncate font-medium text-[#d6e2dc]">
            <Activity className="h-3.5 w-3.5 shrink-0 text-[#bcff01]" />
            <span className="truncate">{thread.stage}</span>
          </span>
        </div>

        <div className="grid grid-cols-[82px_1fr] items-start gap-2">
          <span className="pt-0.5 text-[#75847e]">Opens</span>
          <div className="min-w-0">
            {openSummary.sentCount === 0 ? (
              <span className="text-[#75847e]">No email sent yet</span>
            ) : openSummary.hasOpened ? (
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold ${
                    openSummary.proxyOnly
                      ? "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]"
                      : "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]"
                  }`}
                >
                  <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    Opened {openSummary.totalOpens}×
                    {openSummary.proxyOnly ? " (Proxy)" : ""}
                  </span>
                </span>
                {openSummary.lastOpenedAt && (
                  <p className="mt-1 font-mono text-[10px] text-[#8b9892]">
                    Last: {formatOpenTimestamp(openSummary.lastOpenedAt)}
                  </p>
                )}
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#161e1d] px-2 py-0.5 font-mono text-[10.5px] text-[#8b9892]">
                <EyeOff className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Not opened yet</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Found in this email (from Team Guide v2 PDF Page 5 & 11) */}
      {thread.extractedContacts.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#9bd9b2]/15 bg-[#0c1211] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9bd9b2]">
              <Sparkles className="h-3 w-3 text-[#bcff01]" />
              Found in this email
            </span>
            {unsavedContacts.length > 0 && (
              <span className="font-mono text-[10px] text-[#7c8c86]">
                Confirm to save
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            {thread.extractedContacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#141c1b] px-2.5 py-1.5 text-[11px]"
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate font-mono text-[#d6e2dc]">
                  {contact.type === "phone" ? (
                    <Phone className="h-3 w-3 shrink-0 text-[#4d9472]" />
                  ) : (
                    <Mail className="h-3 w-3 shrink-0 text-[#4d9472]" />
                  )}
                  <span className="truncate">{contact.value}</span>
                </span>
                {contact.saved ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#c1ed38]">
                    <Check className="h-3 w-3" />
                    Saved
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSaveExtractedContact(thread.id, contact.id)}
                    className="shrink-0 rounded-md border border-[#bcff01]/35 bg-[#2a4c3c]/50 px-2 py-0.5 font-mono text-[10px] font-medium text-[#bcff01] transition-colors hover:bg-[#bcff01] hover:text-[#050908]"
                  >
                    Save
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Booked Meetings */}
      {thread.meetings.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#bcff01]/20 bg-[#101c16] p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#c1ed38]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Booked Meetings ({thread.meetings.length})</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {thread.meetings.map((m) => (
              <a
                key={m.id}
                href={m.joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-lg bg-[#16261e] px-2.5 py-1.5 text-[11px] transition-colors hover:bg-[#1e3529]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-[#eef2f0] group-hover:text-[#bcff01]">
                    {m.title}
                  </p>
                  <ExternalLink className="h-3 w-3 shrink-0 text-[#9bd9b2] opacity-70 group-hover:opacity-100" />
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-[#9bd9b2]">
                  {m.when} · {m.serviceType}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Notes Section */}
      <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#eef2f0]">
            <FileText className="h-3.5 w-3.5 text-amber-400" />
            <span>Notes</span>
          </div>

          {thread.notes.length === 0 ? (
            <p className="text-[11.5px] text-[#75847e]">
              No notes recorded for this lead yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {thread.notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-lg border border-white/[0.05] bg-[#161e1d]/80 p-2.5"
                >
                  <p className="text-[11.5px] leading-relaxed text-[#cdd7d3]">
                    {note.text}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#75847e]">
                    Added {note.addedAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {addingNote ? (
          <form onSubmit={handleCreateNote} className="flex flex-col gap-2">
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={2}
              placeholder="Write a quick note about this lead..."
              className="w-full resize-none rounded-lg border border-[#9bd9b2]/20 bg-[#0b100f] px-2.5 py-2 text-xs text-[#eef2f0] placeholder:text-[#6e7d77] focus:border-[#bcff01]/50 focus:outline-none"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAddingNote(false);
                  setNoteDraft("");
                }}
                className="rounded-lg px-2.5 py-1 text-[11px] text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#d6feb8] px-3 py-1 text-[11px] font-semibold text-[#050908] hover:bg-[#bcff01]"
              >
                Save Note
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAddingNote(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#161e1d] py-2 text-xs font-medium text-[#cdd7d3] transition-colors hover:border-[#bcff01]/40 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Note</span>
          </button>
        )}
      </div>
    </aside>
  );
}
