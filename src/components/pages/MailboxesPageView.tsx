"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Server,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Mail,
  KeyRound,
  Copy,
  Check,
  Trash2,
  Power,
  X,
  ArrowUpRight,
  Sparkles,
  Megaphone,
} from "lucide-react";
import type {
  MailflareDnsStatus,
  MailflareDomain,
  MailflareIntegrationPublic,
  MailflareMailbox,
} from "@/types";

export function MailboxesPageView() {
  const router = useRouter();
  const [domains, setDomains] = useState<MailflareDomain[]>([]);
  const [dnsMap, setDnsMap] = useState<Record<string, MailflareDnsStatus>>({});
  const [mailboxes, setMailboxes] = useState<MailflareMailbox[]>([]);
  const [rules, setRules] = useState<Record<string, string[]>>({});
  const [availableCampaigns, setAvailableCampaigns] = useState<string[]>([]);
  const [integration, setIntegration] =
    useState<MailflareIntegrationPublic | null>(null);
  const [mailflareError, setMailflareError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Create Custom Email modal
  const [createEmailOpen, setCreateEmailOpen] = useState(false);
  const [selectedDomainId, setSelectedDomainId] = useState("");
  const [localPart, setLocalPart] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Connect Domain modal
  const [connectDomainOpen, setConnectDomainOpen] = useState(false);
  const [newHostname, setNewHostname] = useState("");
  const [domainError, setDomainError] = useState<string | null>(null);

  // Integration & Keys modal
  const [keysModalOpen, setKeysModalOpen] = useState(false);
  const [keyBaseUrl, setKeyBaseUrl] = useState("");
  const [keyMcpUrl, setKeyMcpUrl] = useState("");
  const [keyAdmin, setKeyAdmin] = useState("");
  const [keyPersonal, setKeyPersonal] = useState("");
  const [keyWebhook, setKeyWebhook] = useState("");

  // Add new custom campaign type
  const [newCampaignType, setNewCampaignType] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const applyPayload = (data: {
    domains?: MailflareDomain[];
    dns?: Record<string, MailflareDnsStatus>;
    mailboxes?: MailflareMailbox[];
    domainCampaignRules?: Record<string, string[]>;
    availableCampaigns?: string[];
    integration?: MailflareIntegrationPublic;
    mailflareError?: string | null;
  }) => {
    if (Array.isArray(data.domains)) {
      setDomains(data.domains);
      setSelectedDomainId((prev) => prev || data.domains?.[0]?.id || "");
    }
    if (data.dns) setDnsMap(data.dns);
    if (Array.isArray(data.mailboxes)) setMailboxes(data.mailboxes);
    if (data.domainCampaignRules) setRules(data.domainCampaignRules);
    if (Array.isArray(data.availableCampaigns)) {
      setAvailableCampaigns(data.availableCampaigns);
    }
    if (data.integration) {
      setIntegration(data.integration);
      setKeyBaseUrl((prev) => prev || data.integration!.baseUrl);
      setKeyMcpUrl((prev) => prev || data.integration!.mcpUrl);
    }
    setMailflareError(data.mailflareError ?? null);
  };

  const refreshData = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/mailboxes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        applyPayload(data);
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/mailboxes", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) applyPayload(data);
      })
      .catch(() => {
        // Keep initial state
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreateCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const cleanedLocal = localPart.trim().toLowerCase().replace(/[^a-z0-9._+-]/g, "");
    if (!selectedDomainId || !cleanedLocal) {
      setCreateError("Select a domain and enter a valid email prefix.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_mailbox",
          domainId: selectedDomainId,
          localPart: cleanedLocal,
          displayName: displayName.trim(),
          type: "personal",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error ?? "Failed to create custom email");
        return;
      }
      setCreateEmailOpen(false);
      setLocalPart("");
      setDisplayName("");
      await refreshData();
      showToast("Custom email created in Mailflare");
    } catch {
      setCreateError("Network error while creating mailbox");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConnectDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setDomainError(null);
    const hostname = newHostname.trim().toLowerCase();
    if (!hostname) {
      setDomainError("Enter a domain hostname.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect_domain",
          hostname,
          enableRouting: true,
          enableSending: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDomainError(data.error ?? "Unable to connect domain");
        return;
      }
      setConnectDomainOpen(false);
      setNewHostname("");
      await refreshData();
      showToast(`Connected ${hostname}`);
    } catch {
      setDomainError("Failed to connect domain");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupDns = async (
    domainId: string,
    record: "mx" | "spf" | "dkim" | "dmarc"
  ) => {
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup_dns", domainId, record }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? `DNS setup failed for ${record.toUpperCase()}`);
        return;
      }
      await refreshData();
      showToast(`${record.toUpperCase()} DNS record synced`);
    } catch {
      showToast("DNS request failed");
    }
  };

  const handleToggleMailboxDisabled = async (mb: MailflareMailbox) => {
    try {
      const res = await fetch(`/api/mailboxes/${encodeURIComponent(mb.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabled: !mb.disabled }),
      });
      if (res.ok) {
        await refreshData();
        showToast(mb.disabled ? `Enabled ${mb.address}` : `Paused ${mb.address}`);
      }
    } catch {
      showToast("Unable to update mailbox");
    }
  };

  const handleDeleteMailbox = async (mb: MailflareMailbox) => {
    try {
      const res = await fetch(`/api/mailboxes/${encodeURIComponent(mb.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Cannot delete mailbox");
        return;
      }
      await refreshData();
      showToast(`Removed ${mb.address}`);
    } catch {
      showToast("Delete failed");
    }
  };

  const handleToggleDomainCampaign = async (domain: string, campaign: string) => {
    const current = rules[domain] ?? [];
    const next = current.includes(campaign)
      ? current.filter((c) => c !== campaign)
      : [...current, campaign];

    setRules((prev) => ({ ...prev, [domain]: next }));
    try {
      const res = await fetch("/api/mailboxes/rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, campaigns: next }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.domainCampaignRules) setRules(data.domainCampaignRules);
        showToast(`Updated ${domain} campaign routing`);
      }
    } catch {
      showToast("Failed to save routing rule");
    }
  };

  const handleAddCampaignType = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCampaignType.trim();
    if (!trimmed) return;
    try {
      const res = await fetch("/api/mailboxes/rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addCampaignType: trimmed }),
      });
      if (res.ok) {
        setAvailableCampaigns((prev) =>
          prev.includes(trimmed) ? prev : [...prev, trimmed]
        );
        setNewCampaignType("");
        showToast(`Added campaign type "${trimmed}"`);
      }
    } catch {
      showToast("Could not add campaign type");
    }
  };

  const handleSaveIntegrationKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/integrations/mailflare", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: keyBaseUrl.trim(),
          mcpUrl: keyMcpUrl.trim(),
          adminApiKey: keyAdmin.trim(),
          personalApiKey: keyPersonal.trim(),
          webhookSecret: keyWebhook.trim(),
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as MailflareIntegrationPublic;
        setIntegration(updated);
        setKeyAdmin("");
        setKeyPersonal("");
        setKeyWebhook("");
        setKeysModalOpen(false);
        await refreshData();
        showToast("Mailflare configuration saved");
      }
    } catch {
      showToast("Failed to save credentials");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyWebhook = async () => {
    if (!integration?.inboundWebhookUrl) return;
    try {
      await navigator.clipboard.writeText(integration.inboundWebhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const selectedDomainObj = domains.find((d) => d.id === selectedDomainId);

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 pb-10 sm:px-6">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Mailboxes &amp; Mailflare Domains
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                mailflareError
                  ? "border-amber-400/35 bg-[#2a2112] text-[#fbbf24]"
                  : "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]"
              }`}
            >
              {mailflareError ? "Mailflare Alert" : "Mailflare Live"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#8b9892]">
            Create custom email mailboxes on Mailflare ({integration?.baseUrl ?? "mail.devsohail.tech"}),
            verify DNS health, and assign which campaigns each domain handles in Inbox.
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
            onClick={refreshData}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-2 text-xs font-medium text-[#cdd7d3] hover:border-[#9bd9b2]/35 hover:text-white"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-[#bcff01]" : ""}`}
            />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={() => setKeysModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-2 text-xs font-medium text-[#eef2f0] hover:border-[#bcff01]/45"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span>API Keys &amp; Webhook</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateEmailOpen(true)}
            disabled={domains.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] shadow-[0_0_16px_rgba(188,255,1,0.22)] transition-colors hover:bg-[#bcff01] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
            Create Custom Email
          </button>
        </div>
      </div>

      {/* Warning banner if Personal Send Key or Webhook Secret isn't added yet */}
      {integration && (!integration.hasPersonalKey || !integration.hasWebhookSecret) && (
        <div className="mb-4 flex flex-col justify-between gap-2 rounded-xl border border-amber-400/25 bg-[#1f1a10]/90 p-3.5 text-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
            <div>
              <p className="font-semibold text-[#fde68a]">
                Complete Mailflare Send &amp; Webhook Setup
              </p>
              <p className="mt-0.5 text-[11.5px] text-[#cbb88b]">
                Admin key is connected ({domains.length} domains, {mailboxes.length} mailboxes).{" "}
                {!integration.hasPersonalKey &&
                  "Add a Personal API key (send scope) from Mailflare Settings → API keys to dispatch live emails from Inbox. "}
                {!integration.hasWebhookSecret &&
                  "Set your Webhook Secret for authenticated inbound replies."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setKeysModalOpen(true)}
            className="shrink-0 rounded-lg border border-amber-400/40 bg-[#2a2112] px-3 py-1.5 text-[11px] font-semibold text-[#fbbf24] hover:bg-amber-400 hover:text-[#050908]"
          >
            Configure Keys
          </button>
        </div>
      )}

      {mailflareError && (
        <div className="mb-4 rounded-xl border border-rose-400/35 bg-[#2a131a] px-4 py-3 text-xs text-rose-200">
          Mailflare connection note: {mailflareError}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-start justify-between rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4">
          <div>
            <span className="text-xs font-medium text-[#96a49e]">
              Mailflare Domains
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#bcff01]">
              {loading ? "—" : domains.length}
            </p>
            <p className="mt-1 text-[11px] text-[#75847e]">
              Cloudflare DNS authenticated
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.06] bg-[#1a2e1f] text-[#bcff01]">
            <Globe className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-start justify-between rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4">
          <div>
            <span className="text-xs font-medium text-[#96a49e]">
              Custom Mailboxes
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-white">
              {loading ? "—" : mailboxes.length}
            </p>
            <p className="mt-1 text-[11px] text-[#75847e]">
              Synced live from Mailflare
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.06] bg-[#1a2221] text-[#9bd9b2]">
            <Mail className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-start justify-between rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4">
          <div>
            <span className="text-xs font-medium text-[#96a49e]">
              Domain Routing Rules
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#38bdf8]">
              {Object.keys(rules).length}
            </p>
            <p className="mt-1 text-[11px] text-[#75847e]">
              Campaign scoping active in Inbox
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.06] bg-[#11222e] text-[#38bdf8]">
            <Megaphone className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-start justify-between rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4">
          <div>
            <span className="text-xs font-medium text-[#96a49e]">
              Live Dispatch Status
            </span>
            <p
              className={`mt-1.5 font-mono text-lg font-bold ${
                integration?.hasPersonalKey ? "text-[#bcff01]" : "text-[#fbbf24]"
              }`}
            >
              {integration?.hasPersonalKey ? "Ready" : "Needs Send Key"}
            </p>
            <p className="mt-1 text-[11px] text-[#75847e]">
              {integration?.hasWebhookSecret
                ? "Webhook signature verified"
                : "Webhook secret pending"}
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.06] bg-[#161e1d] text-[#9bd9b2]">
            <Server className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Section 1: Domains, DNS Health & Domain-to-Campaign Routing */}
      <section className="mt-5 rounded-2xl border border-white/[0.07] bg-[#0e1413]/95 p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Domains &amp; Campaign Routing Rules
            </h2>
            <p className="mt-0.5 text-xs text-[#8b9892]">
              Assign which campaign types each domain handles. When a mailbox is
              selected in Inbox, only conversations matching its domain&apos;s
              assigned campaigns are displayed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleAddCampaignType} className="flex gap-1.5">
              <input
                id="new-campaign-type"
                name="newCampaignType"
                type="text"
                value={newCampaignType}
                onChange={(e) => setNewCampaignType(e.target.value)}
                placeholder="Add campaign type..."
                className="w-40 rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1.5 text-xs text-[#eef2f0] placeholder:text-[#6e7d77] focus:border-[#bcff01]/45 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-xs font-medium text-[#cdd7d3] hover:border-[#bcff01]/40 hover:text-[#bcff01]"
              >
                Add
              </button>
            </form>
            <button
              type="button"
              onClick={() => setConnectDomainOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#bcff01]/35 bg-[#1a2e1f] px-3 py-1.5 text-xs font-medium text-[#bcff01] hover:bg-[#bcff01] hover:text-[#050908]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Connect Domain</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {domains.map((dom) => {
            const dns = dnsMap[dom.id];
            const auth = dns?.auth ?? {};
            const assignedCampaigns = rules[dom.hostname] ?? [];
            const domMailboxes = mailboxes.filter(
              (m) => m.hostname === dom.hostname
            );

            return (
              <article
                key={dom.id}
                className="rounded-xl border border-white/[0.07] bg-[#111717]/95 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-[#bcff01]" />
                      <h3 className="text-sm font-bold text-white">
                        {dom.hostname}
                      </h3>
                      <span className="rounded-md border border-[#bcff01]/30 bg-[#18291d] px-2 py-0.5 font-mono text-[10px] text-[#c1ed38]">
                        {dom.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#7c8c86]">
                      {domMailboxes.length} mailboxes · Sending:{" "}
                      {dom.sendingProvider ?? "cloudflare"} · Routing:{" "}
                      {dom.routingStatus ?? "ready"}
                    </p>
                  </div>

                  {/* DNS Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["mx", "spf", "dkim", "dmarc"] as const).map((rec) => {
                      const val = auth[rec] ?? "unknown";
                      const ok = val === "ok";
                      return ok ? (
                        <span
                          key={rec}
                          className="inline-flex items-center gap-1 rounded-md border border-[#bcff01]/25 bg-[#142319] px-2 py-0.5 font-mono text-[10px] uppercase text-[#c1ed38]"
                        >
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          {rec}
                        </span>
                      ) : (
                        <button
                          key={rec}
                          type="button"
                          onClick={() => handleSetupDns(dom.id, rec)}
                          title={`Setup ${rec.toUpperCase()} record in Mailflare`}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-[#2a2112] px-2 py-0.5 font-mono text-[10px] uppercase text-[#fbbf24] hover:bg-amber-400 hover:text-[#050908]"
                        >
                          Fix {rec}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Campaign Type Multi-Select */}
                <div className="mt-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#9bd9b2]">
                    <Sparkles className="h-3 w-3 text-[#bcff01]" />
                    <span>
                      Campaign types handled by{" "}
                      <strong className="text-white">{dom.hostname}</strong>:
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCampaigns.map((camp) => {
                      const active = assignedCampaigns.includes(camp);
                      return (
                        <button
                          key={camp}
                          type="button"
                          onClick={() =>
                            handleToggleDomainCampaign(dom.hostname, camp)
                          }
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                              : "border-white/[0.08] bg-[#0b100f] text-[#8b9892] hover:border-white/[0.16] hover:text-white"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{camp}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Custom Email Mailboxes Directory */}
      <section className="mt-4 rounded-2xl border border-white/[0.07] bg-[#0e1413]/95 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Custom Email Addresses (Mailflare)
            </h2>
            <p className="mt-0.5 text-xs text-[#8b9892]">
              All mailboxes synced directly with {integration?.baseUrl ?? "mail.devsohail.tech"}.
              Use them directly inside Inbox for replies and campaign filtering.
            </p>
          </div>
          <span className="font-mono text-xs text-[#7c8c86]">
            {mailboxes.length} total
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {loading ? (
            <div className="rounded-xl border border-white/[0.06] bg-[#111717] p-6 text-center text-xs text-[#7c8c86]">
              Loading mailboxes from Mailflare...
            </div>
          ) : mailboxes.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-[#111717] p-6 text-center text-xs text-[#7c8c86]">
              No mailboxes found yet. Click &quot;Create Custom Email&quot; above.
            </div>
          ) : (
            mailboxes.map((mb) => {
              const domainCampaigns = rules[mb.hostname] ?? [];
              return (
                <article
                  key={mb.id}
                  className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-[#111717]/95 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#bcff01]/25 bg-[#16261d] text-[#bcff01]">
                        <Mail className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-sm font-semibold text-white">
                        {mb.address}
                      </span>
                      {mb.displayName && (
                        <span className="text-xs text-[#96a49e]">
                          ({mb.displayName})
                        </span>
                      )}
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                          mb.disabled
                            ? "border-rose-400/35 bg-[#2a131a] text-rose-300"
                            : "border-[#bcff01]/30 bg-[#18291d] text-[#c1ed38]"
                        }`}
                      >
                        {mb.disabled ? "Paused" : "Active"}
                      </span>
                      <span className="rounded-md border border-white/[0.07] bg-[#161e1d] px-2 py-0.5 font-mono text-[10px] text-[#7c8c86]">
                        {mb.id}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-10 text-[11px]">
                      <span className="text-[#7c8c86]">Related campaigns:</span>
                      {domainCampaigns.length > 0 ? (
                        domainCampaigns.map((c) => (
                          <span
                            key={c}
                            className="rounded-md border border-[#38bdf8]/25 bg-[#10202b] px-2 py-0.5 text-[#7dd3fc]"
                          >
                            {c}
                          </span>
                        ))
                      ) : (
                        <span className="text-[#6e7d77]">
                          All campaigns (no restriction set on {mb.hostname})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-10 lg:shrink-0 lg:pl-0">
                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/inbox?mailbox=${encodeURIComponent(mb.address)}`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#bcff01]/35 bg-[#1a2e1f] px-3 py-1.5 text-[11px] font-medium text-[#bcff01] hover:bg-[#bcff01] hover:text-[#050908]"
                    >
                      <span>Open in Inbox</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleMailboxDisabled(mb)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] hover:border-[#9bd9b2]/35 hover:text-white"
                    >
                      <Power className="h-3 w-3" />
                      <span>{mb.disabled ? "Enable" : "Pause"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteMailbox(mb)}
                      aria-label={`Delete mailbox ${mb.address}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-[#171f1e] text-[#8b9892] hover:border-rose-400/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Create Custom Email Modal */}
      {createEmailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create custom email in Mailflare"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateCustomEmail}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Create Custom Email Mailbox
              </h2>
              <button
                type="button"
                onClick={() => setCreateEmailOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Select Authenticated Domain
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {domains.map((dom) => (
                    <button
                      key={dom.id}
                      type="button"
                      onClick={() => setSelectedDomainId(dom.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left ${
                        selectedDomainId === dom.id
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#cdd7d3]"
                      }`}
                    >
                      <span className="font-mono font-medium">
                        @{dom.hostname}
                      </span>
                      <span className="text-[10.5px] opacity-80">
                        {(rules[dom.hostname] ?? []).join(", ") || "All campaigns"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-email-prefix"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Email Prefix (before @)
                </label>
                <div className="flex items-center rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 focus-within:border-[#bcff01]/45">
                  <input
                    id="custom-email-prefix"
                    name="localPart"
                    type="text"
                    required
                    value={localPart}
                    onChange={(e) => setLocalPart(e.target.value)}
                    placeholder="e.g. outreach"
                    className="min-w-0 flex-1 bg-transparent font-mono text-[#eef2f0] focus:outline-none"
                  />
                  <span className="font-mono text-[#7c8c86]">
                    @{selectedDomainObj?.hostname ?? "domain"}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-email-display"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Sender Display Name
                </label>
                <input
                  id="custom-email-display"
                  name="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Sohail Outreach"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              {createError && (
                <p className="rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-1.5 text-[11px] text-rose-300">
                  {createError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateEmailOpen(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-60"
              >
                {submitting ? "Creating..." : "Create Mailbox"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Connect Domain Modal */}
      {connectDomainOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Connect domain in Mailflare"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleConnectDomain}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Connect Domain to Mailflare
              </h2>
              <button
                type="button"
                onClick={() => setConnectDomainOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mb-3 text-xs text-[#8b9892]">
              Mailflare automatically provisions Cloudflare routing &amp; sending
              records for domains in your Cloudflare zone.
            </p>

            <label
              htmlFor="connect-domain-input"
              className="mb-1 block text-[11px] text-[#8b9892]"
            >
              Domain or Subdomain Hostname
            </label>
            <input
              id="connect-domain-input"
              name="hostname"
              type="text"
              required
              value={newHostname}
              onChange={(e) => setNewHostname(e.target.value)}
              placeholder="e.g. outreach.devsohail.tech"
              className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 font-mono text-xs text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
            />

            {domainError && (
              <p className="mt-2 rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-1.5 text-[11px] text-rose-300">
                {domainError}
              </p>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConnectDomainOpen(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-60"
              >
                {submitting ? "Connecting..." : "Connect Domain"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Integration & Webhook Keys Modal */}
      {keysModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configure Mailflare API keys and webhook"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveIntegrationKeys}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Mailflare API Keys &amp; Webhook
              </h2>
              <button
                type="button"
                onClick={() => setKeysModalOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="rounded-xl border border-white/[0.07] bg-[#0b100f] p-3">
                <span className="text-[10.5px] font-medium text-[#7c8c86]">
                  Inbound Webhook Endpoint (paste in Mailflare Admin → Webhooks)
                </span>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-[11px] text-[#bcff01]">
                    {integration?.inboundWebhookUrl ??
                      "https://leads.devsohail.tech/api/inbound/email"}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="shrink-0 rounded-md border border-white/[0.1] bg-[#161e1d] px-2 py-1 text-[10.5px] text-[#cdd7d3] hover:text-white"
                  >
                    {copiedWebhook ? (
                      <Check className="h-3 w-3 text-[#bcff01]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="mf-base-url"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Mailflare Server Base URL
                </label>
                <input
                  id="mf-base-url"
                  name="baseUrl"
                  type="url"
                  value={keyBaseUrl}
                  onChange={(e) => setKeyBaseUrl(e.target.value)}
                  placeholder="https://mail.devsohail.tech"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="mf-personal-key"
                  className="mb-1 flex items-center justify-between text-[11px] text-[#8b9892]"
                >
                  <span>Personal Send API Key (Settings → API keys)</span>
                  <span
                    className={
                      integration?.hasPersonalKey
                        ? "text-[#bcff01]"
                        : "text-[#fbbf24]"
                    }
                  >
                    {integration?.hasPersonalKey ? "Configured" : "Not set"}
                  </span>
                </label>
                <input
                  id="mf-personal-key"
                  name="personalApiKey"
                  type="password"
                  value={keyPersonal}
                  onChange={(e) => setKeyPersonal(e.target.value)}
                  placeholder="Leave blank to keep current key"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="mf-webhook-secret"
                  className="mb-1 flex items-center justify-between text-[11px] text-[#8b9892]"
                >
                  <span>Webhook Signing Secret</span>
                  <span
                    className={
                      integration?.hasWebhookSecret
                        ? "text-[#bcff01]"
                        : "text-[#fbbf24]"
                    }
                  >
                    {integration?.hasWebhookSecret ? "Configured" : "Optional"}
                  </span>
                </label>
                <input
                  id="mf-webhook-secret"
                  name="webhookSecret"
                  type="password"
                  value={keyWebhook}
                  onChange={(e) => setKeyWebhook(e.target.value)}
                  placeholder="whsec_... (leave blank to keep current)"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="mf-admin-key"
                  className="mb-1 flex items-center justify-between text-[11px] text-[#8b9892]"
                >
                  <span>Admin API Key (domains &amp; mailboxes)</span>
                  <span
                    className={
                      integration?.hasAdminKey
                        ? "text-[#bcff01]"
                        : "text-rose-400"
                    }
                  >
                    {integration?.hasAdminKey ? "Configured" : "Missing"}
                  </span>
                </label>
                <input
                  id="mf-admin-key"
                  name="adminApiKey"
                  type="password"
                  value={keyAdmin}
                  onChange={(e) => setKeyAdmin(e.target.value)}
                  placeholder="Leave blank to keep current admin key"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setKeysModalOpen(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Save Credentials"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
