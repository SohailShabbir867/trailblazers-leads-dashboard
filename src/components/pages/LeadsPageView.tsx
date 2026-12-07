"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Plus,
  Upload,
  Search,
  Mail,
  Building2,
  ArrowUpRight,
  ChevronDown,
  Check,
  Trash2,
  X,
  Megaphone,
  Globe,
  Tag,
} from "lucide-react";
import {
  DEFAULT_CAMPAIGN_TYPES,
  DEFAULT_LEAD_CATEGORIES,
} from "@/config/inbox";
import type { InboxThread } from "@/types";
import { SectionSkeleton } from "@/components/ui/LoadingState";

function parseCsvText(raw: string): Array<{
  leadName?: string;
  email?: string;
  company?: string;
  website?: string;
  phone?: string;
  need?: string;
  category?: string;
  campaign?: string;
}> {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitLine = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if ((ch === "," || ch === "\t") && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const firstCells = splitLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.some((c) => c.includes("email")) ||
    firstCells.some((c) => c.includes("name")) ||
    firstCells.some((c) => c.includes("company")) ||
    firstCells.some((c) => c.includes("campaign"));

  if (!hasHeader) {
    return lines
      .map((l) => {
        const cols = splitLine(l);
        const email = cols.find((c) => c.includes("@")) ?? "";
        const name = cols.find((c) => c && !c.includes("@")) ?? "";
        return { leadName: name, email };
      })
      .filter((r) => Boolean(r.email));
  }

  const header = firstCells;
  const idxOf = (keys: string[]) =>
    header.findIndex((h) => keys.some((k) => h.includes(k)));

  const iName = idxOf(["name", "owner", "contact"]);
  const iEmail = idxOf(["email", "mail"]);
  const iCompany = idxOf(["company", "hostel", "business", "org"]);
  const iWebsite = idxOf(["website", "url", "site", "domain"]);
  const iPhone = idxOf(["phone", "mobile", "tel", "whatsapp"]);
  const iNeed = idxOf(["need", "service", "notes"]);
  const iCategory = idxOf(["category", "focus", "niche"]);
  const iCampaign = idxOf(["campaign", "type"]);

  return lines
    .slice(1)
    .map((line) => {
      const cols = splitLine(line);
      return {
        leadName: iName >= 0 ? cols[iName] : undefined,
        email: iEmail >= 0 ? cols[iEmail] : undefined,
        company: iCompany >= 0 ? cols[iCompany] : undefined,
        website: iWebsite >= 0 ? cols[iWebsite] : undefined,
        phone: iPhone >= 0 ? cols[iPhone] : undefined,
        need: iNeed >= 0 ? cols[iNeed] : undefined,
        category: iCategory >= 0 ? cols[iCategory] : undefined,
        campaign: iCampaign >= 0 ? cols[iCampaign] : undefined,
      };
    })
    .filter((r) => Boolean(r.email?.includes("@")));
}

export function LeadsPageView() {
  const router = useRouter();
  const [leads, setLeads] = useState<InboxThread[]>([]);
  const [mailboxes, setMailboxes] = useState<string[]>([
    "contact@devsohail.tech",
    "support@roombridge.site",
  ]);
  const [campaigns, setCampaigns] = useState<string[]>([
    ...DEFAULT_CAMPAIGN_TYPES,
  ]);
  const [categories, setCategories] = useState<string[]>([
    ...DEFAULT_LEAD_CATEGORIES,
  ]);
  const [loading, setLoading] = useState(true);

  const [campaignFilter, setCampaignFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [openCampaignRowId, setOpenCampaignRowId] = useState<string | null>(
    null
  );
  const [openCategoryRowId, setOpenCategoryRowId] = useState<string | null>(
    null
  );
  const [openMailboxRowId, setOpenMailboxRowId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add Single Lead Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newWebsite, setNewWebsite] = useState("");
  const [newNeed, setNewNeed] = useState("");
  const [newCategory, setNewCategory] = useState<string>("Website Development");
  const [newCampaign, setNewCampaign] = useState<string>("Software Services");
  const [newMailbox, setNewMailbox] = useState<string>("");

  // Import CSV / Bulk Leads Modal
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importCampaign, setImportCampaign] =
    useState<string>("Software Services");
  const [importMailbox, setImportMailbox] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/leads", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.leads)) setLeads(data.leads);
        if (Array.isArray(data.mailboxes) && data.mailboxes.length > 0) {
          setMailboxes(data.mailboxes);
        }
        if (Array.isArray(data.availableCampaigns)) {
          setCampaigns(data.availableCampaigns);
        }
        if (Array.isArray(data.availableCategories)) {
          setCategories(data.availableCategories);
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

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (campaignFilter !== "All" && l.campaign !== campaignFilter) {
        return false;
      }
      if (
        categoryFilter !== "All" &&
        (l.category?.trim() || "Website & Software") !== categoryFilter
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${l.leadName} ${l.email} ${l.company} ${l.campaign} ${l.category ?? ""} ${l.mailbox} ${l.need}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, campaignFilter, categoryFilter, searchQuery]);

  const handleUpdateLead = async (
    threadId: string,
    patch: { campaign?: string; category?: string; mailbox?: string }
  ) => {
    setOpenCampaignRowId(null);
    setOpenCategoryRowId(null);
    setOpenMailboxRowId(null);
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, ...patch }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.leads)) setLeads(data.leads);
        showToast(
          patch.campaign
            ? `Campaign set to ${patch.campaign}`
            : patch.category
              ? `Category set to ${patch.category}`
              : `Mailbox set to ${patch.mailbox}`
        );
      }
    } catch {
      showToast("Update failed");
    }
  };

  const handleDeleteLead = async (id: string) => {
    try {
      const res = await fetch(`/api/leads?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.leads)) setLeads(data.leads);
        showToast("Lead deleted");
      }
    } catch {
      showToast("Delete failed");
    }
  };

  const handleAddSingleLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leads: [
            {
              leadName: newName.trim(),
              email: newEmail.trim(),
              company: newCompany.trim(),
              phone: newPhone.trim(),
              website: newWebsite.trim(),
              need: newNeed.trim(),
              category: newCategory,
              campaign: newCampaign,
              mailbox: newMailbox || undefined,
            },
          ],
          defaultCampaign: newCampaign,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.leads)) setLeads(data.leads);
        setAddOpen(false);
        setNewName("");
        setNewEmail("");
        setNewCompany("");
        setNewPhone("");
        setNewWebsite("");
        setNewNeed("");
        showToast("Lead added");
      }
    } catch {
      showToast("Failed to add lead");
    } finally {
      setSubmitting(false);
    }
  };

  const handleImportCsvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCsvText(importText);
    if (parsed.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leads: parsed,
          defaultCampaign: importCampaign,
          defaultMailbox: importMailbox || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.leads)) setLeads(data.leads);
        setImportOpen(false);
        setImportText("");
        showToast(`Imported ${data.added} leads (${data.skipped} skipped)`);
      }
    } catch {
      showToast("Import failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const parsedPreviewCount = useMemo(
    () => parseCsvText(importText).length,
    [importText]
  );

  return (
    <div className="mx-auto w-full max-w-[1560px] pl-16 pr-4 pb-10 sm:pl-20 sm:pr-7">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Leads &amp; Campaign Assignment
          </h1>
          <p className="mt-0.5 text-xs text-[#8b9892]">
            Organize leads between RoomBridge Hostels (`roombridge.site`) and
            Software Services (`devsohail.tech`), import CSV lists, and jump
            into Inbox threads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toast && (
            <span className="rounded-lg border border-[#bcff01]/35 bg-[#192b1e] px-2.5 py-1 font-mono text-[11px] text-[#bcff01]">
              {toast}
            </span>
          )}
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-2 text-xs font-medium text-[#eef2f0] hover:border-[#bcff01]/45 hover:text-[#bcff01]"
          >
            <Upload className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span>Import CSV / Paste</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] shadow-[0_0_16px_rgba(188,255,1,0.22)] hover:bg-[#bcff01]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
            Add Lead
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setCampaignFilter("All")}
          className={`flex items-start justify-between rounded-xl border bg-[#111717]/92 p-4 text-left transition-all hover:bg-[#151d1c] ${
            campaignFilter === "All"
              ? "border-[#bcff01]/40"
              : "border-white/[0.06]"
          }`}
        >
          <div>
            <span className="text-xs font-medium text-[#96a49e]">
              Total Leads
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-white">
              {loading ? "—" : leads.length}
            </p>
            <p className="mt-1 text-[11px] text-[#75847e]">
              All imported &amp; inbound prospects
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.06] bg-[#1a2221] text-[#9bd9b2]">
            <Users className="h-4 w-4" />
          </div>
        </button>

        {campaigns.slice(0, 2).map((camp, idx) => {
          const count = leads.filter((l) => l.campaign === camp).length;
          const active = campaignFilter === camp;
          const isHostel = camp.toLowerCase().includes("roombridge");
          return (
            <button
              key={camp}
              type="button"
              onClick={() =>
                setCampaignFilter((prev) => (prev === camp ? "All" : camp))
              }
              className={`flex items-start justify-between rounded-xl border bg-[#111717]/92 p-4 text-left transition-all hover:bg-[#151d1c] ${
                active ? "border-[#bcff01]/40" : "border-white/[0.06]"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-[#96a49e]">
                  {camp}
                </span>
                <p
                  className={`mt-1.5 font-mono text-2xl font-bold ${
                    idx === 0 ? "text-[#bcff01]" : "text-[#38bdf8]"
                  }`}
                >
                  {loading ? "—" : count}
                </p>
                <p className="mt-1 text-[11px] text-[#75847e]">
                  {isHostel
                    ? "Hostel owners via roombridge.site"
                    : "Web / Software / Design via devsohail.tech"}
                </p>
              </div>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.06] ${
                  idx === 0
                    ? "bg-[#1a2e1f] text-[#bcff01]"
                    : "bg-[#11222e] text-[#38bdf8]"
                }`}
              >
                <Megaphone className="h-4 w-4" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-white/[0.06] bg-[#111717]/85 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...campaigns] as const).map((camp) => {
            const active = campaignFilter === camp;
            const count =
              camp === "All"
                ? leads.length
                : leads.filter((l) => l.campaign === camp).length;
            return (
              <button
                key={camp}
                type="button"
                onClick={() => setCampaignFilter(camp)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#2a4c3c]/75 text-[#bcff01] ring-1 ring-[#bcff01]/35"
                    : "bg-[#171f1e] text-[#96a49e] hover:bg-[#1d2725] hover:text-white"
                }`}
              >
                <span>{camp}</span>
                <span className="rounded bg-[#0e1413] px-1.5 py-0.5 font-mono text-[10px] text-[#8b9892]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7d77]" />
          <input
            id="leads-search"
            name="leadsSearch"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, company, category..."
            aria-label="Search leads"
            className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#6e7d77] focus:border-[#bcff01]/45 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.05] bg-[#111717]/65 px-3 py-2">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#7c8c86]">
          <Tag className="h-3 w-3 text-[#4d9472]" />
          Category:
        </span>
        {(["All", ...categories] as const).map((cat) => {
          const count =
            cat === "All"
              ? leads.length
              : leads.filter(
                  (l) => (l.category?.trim() || "Website & Software") === cat
                ).length;
          if (cat !== "All" && count === 0) return null;
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? "bg-[#10202b] text-[#7dd3fc] ring-1 ring-[#38bdf8]/40"
                  : "bg-[#161e1d] text-[#96a49e] hover:text-white"
              }`}
            >
              <span>{cat}</span>
              <span className="rounded bg-[#0b100f] px-1 py-0.2 font-mono text-[10px] text-[#7c8c86]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Leads Table */}
      <div className="mt-3.5 overflow-x-auto rounded-2xl border border-white/[0.07] bg-[#111717]/92">
        {loading ? (
          <div className="p-4">
            <SectionSkeleton cards={3} rows={6} />
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <Users className="h-8 w-8 text-[#4d9472]" strokeWidth={1.6} />
            <p className="mt-3 text-sm font-semibold text-white">
              No leads in workspace yet
            </p>
            <p className="mt-1 max-w-md text-xs text-[#8b9892]">
              Import your RoomBridge hostel-owner leads (`roombridge.site`) or
              Software Services cold leads (`devsohail.tech`) via CSV or Add Lead.
            </p>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Leads CSV</span>
            </button>
          </div>
        ) : (
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#7c8c86]">
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-3 py-3 font-medium">Company / Hostel</th>
                <th className="px-3 py-3 font-medium">Campaign Type</th>
                <th className="px-3 py-3 font-medium">Category</th>
                <th className="px-3 py-3 font-medium">Sender Mailbox</th>
                <th className="px-3 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${lead.avatarTone}`}
                      >
                        {lead.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">
                          {lead.leadName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#7c8c86]">
                          {lead.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-[#cdd7d3]">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#4d9472]" />
                      <span className="truncate">{lead.company}</span>
                    </div>
                    {lead.website && lead.website !== "—" && (
                      <div className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#7dd3fc]">
                        <Globe className="h-2.5 w-2.5" />
                        <span>{lead.website}</span>
                      </div>
                    )}
                  </td>

                  {/* Explicit Manageable Campaign Column */}
                  <td className="px-3 py-3">
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCampaignRowId((p) =>
                            p === lead.id ? null : lead.id
                          );
                          setOpenCategoryRowId(null);
                          setOpenMailboxRowId(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                          lead.campaign.toLowerCase().includes("roombridge")
                            ? "border-[#bcff01]/35 bg-[#1a2e1f] text-[#bcff01]"
                            : "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]"
                        }`}
                      >
                        <span>{lead.campaign}</span>
                        <ChevronDown className="h-3 w-3 opacity-80" />
                      </button>

                      {openCampaignRowId === lead.id && (
                        <div className="absolute left-0 z-30 mt-1 w-48 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                          {campaigns.map((camp) => (
                            <button
                              key={camp}
                              type="button"
                              onClick={() =>
                                handleUpdateLead(lead.id, { campaign: camp })
                              }
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                                lead.campaign === camp
                                  ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                                  : "text-[#cdd7d3] hover:bg-[#17201e]"
                              }`}
                            >
                              <span className="truncate">{camp}</span>
                              {lead.campaign === camp && (
                                <Check className="h-3 w-3 shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Category Column */}
                  <td className="px-3 py-3">
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCategoryRowId((p) =>
                            p === lead.id ? null : lead.id
                          );
                          setOpenCampaignRowId(null);
                          setOpenMailboxRowId(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1 text-[11px] font-medium text-[#cdd7d3] hover:border-[#38bdf8]/40"
                      >
                        <Tag className="h-3 w-3 text-[#38bdf8]" />
                        <span>{lead.category || "Website & Software"}</span>
                        <ChevronDown className="h-3 w-3 opacity-75" />
                      </button>

                      {openCategoryRowId === lead.id && (
                        <div className="absolute left-0 z-30 mt-1 max-h-56 w-52 overflow-y-auto rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                          {categories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() =>
                                handleUpdateLead(lead.id, { category: cat })
                              }
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                                (lead.category || "Website & Software") === cat
                                  ? "bg-[#10202b] font-semibold text-[#7dd3fc]"
                                  : "text-[#cdd7d3] hover:bg-[#17201e]"
                              }`}
                            >
                              <span className="truncate">{cat}</span>
                              {(lead.category || "Website & Software") ===
                                cat && <Check className="h-3 w-3 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Sender Mailbox Column */}
                  <td className="px-3 py-3">
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMailboxRowId((p) =>
                            p === lead.id ? null : lead.id
                          );
                          setOpenCategoryRowId(null);
                          setOpenCampaignRowId(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1 font-mono text-[11px] text-[#9bd9b2] hover:border-[#bcff01]/40"
                      >
                        <Mail className="h-3 w-3 text-[#4d9472]" />
                        <span>{lead.mailbox}</span>
                        <ChevronDown className="h-3 w-3 opacity-75" />
                      </button>

                      {openMailboxRowId === lead.id && (
                        <div className="absolute left-0 z-30 mt-1 max-h-48 w-56 overflow-y-auto rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                          {mailboxes.map((mb) => (
                            <button
                              key={mb}
                              type="button"
                              onClick={() =>
                                handleUpdateLead(lead.id, { mailbox: mb })
                              }
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono text-[11px] ${
                                lead.mailbox === mb
                                  ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                                  : "text-[#cdd7d3] hover:bg-[#17201e]"
                              }`}
                            >
                              <span className="truncate">{mb}</span>
                              {lead.mailbox === mb && (
                                <Check className="h-3 w-3 shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <span className="rounded-md border border-white/[0.08] bg-[#161e1d] px-2 py-0.5 text-[11px] text-[#cdd7d3]">
                      {lead.stage}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/inbox?threadId=${encodeURIComponent(lead.id)}`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#bcff01]/35 bg-[#1a2e1f] px-2.5 py-1 text-[11px] font-medium text-[#bcff01] hover:bg-[#bcff01] hover:text-[#050908]"
                      >
                        <span>Open in Inbox</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLead(lead.id)}
                        aria-label={`Delete ${lead.leadName}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-[#171f1e] text-[#8b9892] hover:border-rose-400/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Lead Modal */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add single lead"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleAddSingleLead}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Add New Lead</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contact Name"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
              />
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email *"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
              />
              <input
                type="text"
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                placeholder="Company or Hostel Name"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
                <input
                  type="text"
                  value={newWebsite}
                  onChange={(e) => setNewWebsite(e.target.value)}
                  placeholder="Website"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={newNeed}
                onChange={(e) => setNewNeed(e.target.value)}
                placeholder="Need (e.g. Hostel registration or Custom app)"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
              />

              <div>
                <span className="mb-1 block text-[11px] text-[#8b9892]">
                  Service Category
                </span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-xs text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-1 block text-[11px] text-[#8b9892]">
                  Campaign Type
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {campaigns.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewCampaign(c)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        newCampaign === c
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1 block text-[11px] text-[#8b9892]">
                  Mailbox (auto-matched if left Default)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewMailbox("")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                      newMailbox === ""
                        ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                        : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                    }`}
                  >
                    Auto by domain
                  </button>
                  {mailboxes.map((mb) => (
                    <button
                      key={mb}
                      type="button"
                      onClick={() => setNewMailbox(mb)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] ${
                        newMailbox === mb
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#cdd7d3]"
                      }`}
                    >
                      {mb}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01]"
              >
                {submitting ? "Saving..." : "Save Lead"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Import CSV / Paste Leads Modal */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Import leads CSV"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleImportCsvSubmit}
            className="w-full max-w-lg rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Import Leads (CSV or Email List)
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Default Campaign for Imported Leads
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {campaigns.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setImportCampaign(c)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        importCampaign === c
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Sender Mailbox
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setImportMailbox("")}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                      importMailbox === ""
                        ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                        : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                    }`}
                  >
                    Auto by domain rules
                  </button>
                  {mailboxes.map((mb) => (
                    <button
                      key={mb}
                      type="button"
                      onClick={() => setImportMailbox(mb)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] ${
                        importMailbox === mb
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#cdd7d3]"
                      }`}
                    >
                      {mb}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-[#8b9892]">
                  Upload `.csv` file or paste rows (`name,email,company,website,phone,campaign`)
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="mb-2 block w-full text-[11px] text-[#9bd9b2] file:mr-3 file:rounded-lg file:border-0 file:bg-[#1a2e1f] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#bcff01]"
                />
                <textarea
                  rows={6}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={`name,email,company,website,phone,campaign\nAli Raza,ali@brightstay.example,BrightStay Hostel,brightstay.example,+92 300 1234567,RoomBridge Hostels`}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] p-3 font-mono text-[11px] text-[#eef2f0] placeholder:text-[#55635e] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <p className="font-mono text-[11px] text-[#9bd9b2]">
                Detected valid lead rows: {parsedPreviewCount}
              </p>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || parsedPreviewCount === 0}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-50"
              >
                {submitting
                  ? "Importing..."
                  : `Import ${parsedPreviewCount} Leads`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
