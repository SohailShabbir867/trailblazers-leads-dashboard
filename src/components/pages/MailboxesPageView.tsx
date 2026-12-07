"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Search,
  ShieldCheck,
  Webhook,
  ExternalLink,
} from "lucide-react";
import type {
  MailboxSmtpPublic,
  MailflareDnsStatus,
  MailflareDomain,
  MailflareIntegrationPublic,
  MailflareMailbox,
} from "@/types";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/75 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0a100f]";

function resolvePublicWebhookUrl(raw?: string): string {
  if (typeof window !== "undefined") {
    if (!raw || raw.includes("0.0.0.0") || raw.includes("127.0.0.1")) {
      return `${window.location.origin}/api/inbound/email`;
    }
  }
  return raw || "https://leads.devsohail.tech/api/inbound/email";
}

export function MailboxesPageView() {
  const router = useRouter();
  const [domains, setDomains] = useState<MailflareDomain[]>([]);
  const [dnsMap, setDnsMap] = useState<Record<string, MailflareDnsStatus>>({});
  const [mailboxes, setMailboxes] = useState<MailflareMailbox[]>([]);
  const [mailboxSmtp, setMailboxSmtp] = useState<
    Record<string, MailboxSmtpPublic>
  >({});
  const [rules, setRules] = useState<Record<string, string[]>>({});
  const [availableCampaigns, setAvailableCampaigns] = useState<string[]>([]);
  const [integration, setIntegration] =
    useState<MailflareIntegrationPublic | null>(null);
  const [mailflareError, setMailflareError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  // Directory filters
  const [domainFilter, setDomainFilter] = useState<string>("All");
  const [mailboxSearch, setMailboxSearch] = useState("");

  // Create Custom Email modal (Step 1)
  const [createEmailOpen, setCreateEmailOpen] = useState(false);
  const [selectedDomainId, setSelectedDomainId] = useState("");
  const [localPart, setLocalPart] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Per-mailbox Google App Password modal (Step 2)
  const [smtpModalMailbox, setSmtpModalMailbox] =
    useState<MailflareMailbox | null>(null);
  const [smtpJustCreated, setSmtpJustCreated] = useState(false);
  const [smtpGmail, setSmtpGmail] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpSenderName, setSmtpSenderName] = useState("");
  const [smtpError, setSmtpError] = useState<string | null>(null);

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
    mailboxSmtp?: Record<string, MailboxSmtpPublic>;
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
    if (data.mailboxSmtp) setMailboxSmtp(data.mailboxSmtp);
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCreateEmailOpen(false);
        setConnectDomainOpen(false);
        setKeysModalOpen(false);
        setSmtpModalMailbox(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleCreateCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const cleanedLocal = localPart
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._+-]/g, "");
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
      const rawText = await res.text();
      let data: {
        error?: unknown;
        mailbox?: Partial<MailflareMailbox>;
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        const errMsg =
          typeof data.error === "string"
            ? data.error
            : data.error
              ? JSON.stringify(data.error)
              : `Failed to create custom email (HTTP ${res.status})`;
        setCreateError(errMsg);
        return;
      }

      const domHost = selectedDomainObj?.hostname ?? "";
      const createdAddress =
        data.mailbox?.address ||
        (data.mailbox?.localPart && data.mailbox?.hostname
          ? `${data.mailbox.localPart}@${data.mailbox.hostname}`
          : domHost
            ? `${cleanedLocal}@${domHost}`
            : cleanedLocal);
      const createdDisplay = displayName.trim();

      setCreateEmailOpen(false);
      setLocalPart("");
      setDisplayName("");
      await refreshData();
      showToast(`Created ${createdAddress} in Mailflare`);

      openSmtpModalForMailbox(
        {
          id: data.mailbox?.id ?? createdAddress,
          domainId: selectedDomainId,
          localPart: cleanedLocal,
          hostname: data.mailbox?.hostname ?? domHost,
          address: createdAddress,
          displayName: createdDisplay || null,
          type: "personal",
          disabled: false,
        },
        true
      );
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? `Request failed: ${err.message}`
          : "Network error while creating mailbox"
      );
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
        showToast(
          mb.disabled ? `Enabled ${mb.address}` : `Paused ${mb.address}`
        );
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

  const handleToggleDomainCampaign = async (
    domain: string,
    campaign: string
  ) => {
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

  const publicWebhookUrl = resolvePublicWebhookUrl(
    integration?.inboundWebhookUrl
  );

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(publicWebhookUrl);
      setCopiedWebhook(true);
      showToast("Inbound webhook URL copied");
      setTimeout(() => setCopiedWebhook(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyAddress = async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopiedAddress(addr);
      showToast(`Copied ${addr}`);
      setTimeout(() => setCopiedAddress(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const openCreateForDomain = (domainId: string) => {
    setSelectedDomainId(domainId);
    setCreateError(null);
    setCreateEmailOpen(true);
  };

  const filteredMailboxes = useMemo(() => {
    const q = mailboxSearch.trim().toLowerCase();
    return mailboxes.filter((mb) => {
      if (domainFilter !== "All" && mb.hostname !== domainFilter) {
        return false;
      }
      if (q) {
        const camps = (rules[mb.hostname] ?? []).join(" ");
        const hay = `${mb.address} ${mb.displayName ?? ""} ${mb.hostname} ${camps}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mailboxes, domainFilter, mailboxSearch, rules]);

  const dnsMetrics = useMemo(() => {
    let passed = 0;
    let total = 0;
    domains.forEach((d) => {
      const auth = dnsMap[d.id]?.auth ?? {};
      (["mx", "spf", "dkim", "dmarc"] as const).forEach((rec) => {
        total += 1;
        if (auth[rec] === "ok") passed += 1;
      });
    });
    return { passed, total };
  }, [domains, dnsMap]);

  const activeMailboxesCount = useMemo(
    () => mailboxes.filter((m) => !m.disabled).length,
    [mailboxes]
  );

  const configuredSmtpCount = useMemo(
    () =>
      mailboxes.filter(
        (m) => mailboxSmtp[m.address.toLowerCase()]?.configured
      ).length,
    [mailboxes, mailboxSmtp]
  );

  const openSmtpModalForMailbox = (
    mb: MailflareMailbox,
    justCreated = false
  ) => {
    const existing = mailboxSmtp[mb.address.toLowerCase()];
    setSmtpJustCreated(justCreated);
    setSmtpModalMailbox(mb);
    setSmtpGmail(existing?.gmailAddress ?? "");
    setSmtpSenderName(existing?.senderName ?? mb.displayName ?? "");
    setSmtpPassword("");
    setSmtpError(null);
  };

  const handleSaveMailboxSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smtpModalMailbox) return;
    setSmtpError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/mailboxes/smtp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: smtpModalMailbox.address,
          gmailAddress: smtpGmail.trim(),
          appPassword: smtpPassword.trim(),
          senderName: smtpSenderName.trim(),
          verify: true,
        }),
      });
      const raw = await res.text();
      let data: { error?: string; mailboxSmtp?: Record<string, MailboxSmtpPublic> } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        setSmtpError(
          data.error ?? `Unable to verify Gmail App Password (HTTP ${res.status})`
        );
        return;
      }
      if (data.mailboxSmtp) setMailboxSmtp(data.mailboxSmtp);
      setSmtpModalMailbox(null);
      setSmtpJustCreated(false);
      setSmtpPassword("");
      showToast(`Gmail SMTP verified for ${smtpModalMailbox.address}`);
    } catch (err) {
      setSmtpError(
        err instanceof Error
          ? `Request failed: ${err.message}`
          : "Network error while verifying Gmail SMTP"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMailboxSmtp = async () => {
    if (!smtpModalMailbox) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/mailboxes/smtp?address=${encodeURIComponent(smtpModalMailbox.address)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.mailboxSmtp) {
        setMailboxSmtp(data.mailboxSmtp);
      }
      setSmtpModalMailbox(null);
      showToast(`Removed App Password from ${smtpModalMailbox.address}`);
    } catch {
      setSmtpError("Unable to remove SMTP credentials");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDomainObj = domains.find((d) => d.id === selectedDomainId);

  return (
    <div className="mx-auto w-full max-w-[1560px] pl-16 pr-4 pb-10 sm:pl-20 sm:pr-7">
      {/* Hero Operations Header */}
      <header className="relative mb-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-r from-[#101c19]/95 via-[#0e1514]/95 to-[#0c1211]/95 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-12 h-48 w-72 rounded-full bg-[#bcff01]/[0.06] blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#bcff01]/30 bg-[#18291d] text-[#bcff01]">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Mailboxes &amp; Mailflare Domains
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                  mailflareError
                    ? "border-amber-400/40 bg-[#2a2112] text-[#fde68a]"
                    : "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    mailflareError
                      ? "bg-[#fbbf24]"
                      : "bg-[#bcff01] motion-safe:animate-pulse"
                  }`}
                />
                {mailflareError ? "Mailflare Alert" : "Mailflare Live"}
              </span>
            </div>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#b2c2bb]">
              Provision custom email addresses on{" "}
              <a
                href={integration?.baseUrl ?? "https://mail.devsohail.tech"}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 font-mono text-[#7dd3fc] hover:text-[#bcff01] hover:underline ${FOCUS_RING}`}
              >
                <span>{integration?.baseUrl ?? "https://mail.devsohail.tech"}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              , verify Cloudflare DNS authentication, and isolate which campaigns
              each domain routes in Inbox.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toast && (
              <span
                role="status"
                aria-live="polite"
                className="rounded-lg border border-[#bcff01]/40 bg-[#192b1e] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#bcff01]"
              >
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={refreshData}
              disabled={refreshing}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#131b1a] px-3 py-2 text-xs font-medium text-[#d8e3de] transition-colors duration-150 hover:border-[#9bd9b2]/45 hover:bg-[#192322] hover:text-white disabled:cursor-not-allowed ${FOCUS_RING}`}
            >
              <RefreshCw
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-[#bcff01]" : ""}`}
              />
              <span>Sync</span>
            </button>
            <button
              type="button"
              onClick={() => setKeysModalOpen(true)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#131b1a] px-3 py-2 text-xs font-medium text-[#eef2f0] transition-colors duration-150 hover:border-[#38bdf8]/45 hover:bg-[#142029] ${FOCUS_RING}`}
            >
              <KeyRound
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[#38bdf8]"
              />
              <span>API Keys &amp; Webhook</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateError(null);
                setCreateEmailOpen(true);
              }}
              disabled={domains.length === 0}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] shadow-[0_0_20px_rgba(188,255,1,0.22)] transition-all duration-150 hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
              <span>Create Custom Email</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mailflare Readiness & Webhook Stepper */}
      {integration && (
        <section
          aria-label="Mailflare configuration status"
          className="mb-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-white/[0.07] bg-[#0e1514]/90 p-3 backdrop-blur-md lg:grid-cols-3"
        >
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#121b19] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${integration.hasAdminKey ? "text-[#bcff01]" : "text-rose-400"}`}
              />
              <div>
                <p className="text-xs font-semibold text-white">
                  1. Admin Management API
                </p>
                <p className="text-[11px] text-[#a7b8b1]">
                  {integration.hasAdminKey
                    ? `${domains.length} domains & ${mailboxes.length} mailboxes synced`
                    : "Admin key required to manage domains"}
                </p>
              </div>
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                integration.hasAdminKey
                  ? "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]"
                  : "border-rose-400/35 bg-[#2a131a] text-rose-300"
              }`}
            >
              {integration.hasAdminKey ? "Connected" : "Missing"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#121b19] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <KeyRound
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${configuredSmtpCount > 0 || integration.hasPersonalKey ? "text-[#bcff01]" : "text-[#fbbf24]"}`}
              />
              <div>
                <p className="text-xs font-semibold text-white">
                  2. Outbound Gmail App Password
                </p>
                <p className="text-[11px] text-[#a7b8b1]">
                  {configuredSmtpCount > 0
                    ? `${configuredSmtpCount} / ${mailboxes.length} mailboxes linked via smtp.gmail.com`
                    : "Click App Password on any mailbox below to send via Gmail"}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold ${
                configuredSmtpCount > 0 || integration.hasPersonalKey
                  ? "border-[#bcff01]/30 bg-[#18291d] text-[#c1ed38]"
                  : "border-amber-400/45 bg-[#2a2112] text-[#fde68a]"
              }`}
            >
              {configuredSmtpCount > 0
                ? `${configuredSmtpCount} Ready`
                : "Needs Setup"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-[#121b19] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Webhook
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${integration.hasWebhookSecret ? "text-[#bcff01]" : "text-[#38bdf8]"}`}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">
                  3. Inbound Reply Webhook
                </p>
                <p className="truncate font-mono text-[11px] text-[#9bd9b2]">
                  {publicWebhookUrl}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyWebhook}
              aria-label="Copy inbound webhook URL"
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#182321] px-2.5 py-1 text-[11px] font-medium text-[#dce6e1] transition-colors duration-150 hover:border-[#bcff01]/45 hover:text-white ${FOCUS_RING}`}
            >
              {copiedWebhook ? (
                <>
                  <Check className="h-3 w-3 text-[#bcff01]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {mailflareError && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-400/35 bg-[#2a131a] px-4 py-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>Mailflare connection note: {mailflareError}</span>
        </div>
      )}

      {/* Bento KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-start justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#131e1c]/95 to-[#0e1514]/95 p-4 transition-colors duration-150 hover:border-[#bcff01]/30">
          <div>
            <span className="text-xs font-medium text-[#b2c2bb]">
              Authenticated Domains
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#bcff01]">
              {loading ? "—" : domains.length}
            </p>
            <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
              {dnsMetrics.total > 0
                ? `${dnsMetrics.passed}/${dnsMetrics.total} DNS checks passing`
                : "Cloudflare DNS synced"}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#bcff01]/25 bg-[#1a2e1f] text-[#bcff01]">
            <Globe className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex items-start justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#131e1c]/95 to-[#0e1514]/95 p-4 transition-colors duration-150 hover:border-white/[0.15]">
          <div>
            <span className="text-xs font-medium text-[#b2c2bb]">
              Custom Mailboxes
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-white">
              {loading ? "—" : `${activeMailboxesCount} / ${mailboxes.length}`}
            </p>
            <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
              Active senders synced from Mailflare
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#1a2523] text-[#9bd9b2]">
            <Mail className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex items-start justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#131e1c]/95 to-[#0e1514]/95 p-4 transition-colors duration-150 hover:border-[#38bdf8]/35">
          <div>
            <span className="text-xs font-medium text-[#b2c2bb]">
              Domain Routing Rules
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#38bdf8]">
              {Object.keys(rules).length}
            </p>
            <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
              {availableCampaigns.length} campaign types isolated in Inbox
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#38bdf8]/25 bg-[#11222e] text-[#38bdf8]">
            <Megaphone className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex items-start justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#131e1c]/95 to-[#0e1514]/95 p-4 transition-colors duration-150 hover:border-white/[0.15]">
          <div>
            <span className="text-xs font-medium text-[#b2c2bb]">
              Live Dispatch Status
            </span>
            <p
              className={`mt-1.5 font-mono text-xl font-bold ${
                configuredSmtpCount > 0 || integration?.hasPersonalKey
                  ? "text-[#bcff01]"
                  : "text-[#fbbf24]"
              }`}
            >
              {configuredSmtpCount > 0
                ? "Gmail SMTP Ready"
                : integration?.hasPersonalKey
                  ? "Mailflare Ready"
                  : "Add App Password"}
            </p>
            <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
              {configuredSmtpCount > 0
                ? `${configuredSmtpCount} mailbox${configuredSmtpCount === 1 ? "" : "es"} verified`
                : "Receiving active · Send pending"}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#161e1d] text-[#9bd9b2]">
            <Server className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Main Split Workspace Grid */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Column (5/12): Domains, DNS Health & Campaign Routing */}
        <section className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0e1413]/95 p-4 backdrop-blur-md sm:p-5 xl:col-span-5">
          <div className="mb-4 flex flex-col gap-3 border-b border-white/[0.06] pb-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Domains &amp; Campaign Routing
                </h2>
                <p className="mt-0.5 text-xs text-[#a7b8b1]">
                  Pick which campaign types each domain serves in Inbox.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDomainError(null);
                  setConnectDomainOpen(true);
                }}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#bcff01]/35 bg-[#1a2e1f] px-3 py-1.5 text-xs font-semibold text-[#bcff01] transition-colors duration-150 hover:bg-[#bcff01] hover:text-[#050908] ${FOCUS_RING}`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Connect Domain</span>
              </button>
            </div>

            <form onSubmit={handleAddCampaignType} className="flex gap-2">
              <input
                id="new-campaign-type"
                name="newCampaignType"
                type="text"
                value={newCampaignType}
                onChange={(e) => setNewCampaignType(e.target.value)}
                placeholder="New campaign label (e.g. App Outreach)..."
                aria-label="New campaign type"
                className={`min-w-0 flex-1 rounded-xl border border-white/[0.09] bg-[#090e0d] px-3 py-1.5 text-xs text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/50 focus:outline-none ${FOCUS_RING}`}
              />
              <button
                type="submit"
                className={`cursor-pointer rounded-xl border border-white/[0.1] bg-[#16201e] px-3 py-1.5 text-xs font-medium text-[#dce6e1] transition-colors duration-150 hover:border-[#bcff01]/45 hover:text-[#bcff01] ${FOCUS_RING}`}
              >
                + Add Campaign
              </button>
            </form>
          </div>

          <div className="flex flex-col gap-3">
            {domains.map((dom) => {
              const dns = dnsMap[dom.id];
              const auth = dns?.auth ?? {};
              const assignedCampaigns = rules[dom.hostname] ?? [];
              const domMailboxes = mailboxes.filter(
                (m) => m.hostname === dom.hostname
              );
              const isSelectedFilter = domainFilter === dom.hostname;

              return (
                <article
                  key={dom.id}
                  className={`rounded-xl border p-4 transition-colors duration-150 ${
                    isSelectedFilter
                      ? "border-[#bcff01]/40 bg-[#131d19]"
                      : "border-white/[0.07] bg-[#111817]/95 hover:border-white/[0.14]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Globe
                          className="h-4 w-4 text-[#bcff01]"
                          aria-hidden="true"
                        />
                        <h3 className="font-mono text-sm font-bold text-white">
                          {dom.hostname}
                        </h3>
                        <span className="rounded-md border border-[#bcff01]/30 bg-[#18291d] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#c1ed38]">
                          {dom.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
                        {domMailboxes.length} mailbox
                        {domMailboxes.length === 1 ? "" : "es"} · Provider:{" "}
                        {dom.sendingProvider ?? "cloudflare"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDomainFilter((prev) =>
                            prev === dom.hostname ? "All" : dom.hostname
                          )
                        }
                        className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                          isSelectedFilter
                            ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                            : "border-white/[0.09] bg-[#161f1e] text-[#c8d6d0] hover:text-white"
                        } ${FOCUS_RING}`}
                      >
                        {isSelectedFilter ? "Showing" : "Filter"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openCreateForDomain(dom.id)}
                        className={`cursor-pointer rounded-lg border border-white/[0.1] bg-[#161f1e] px-2 py-1 text-[11px] font-medium text-[#c8d6d0] transition-colors duration-150 hover:border-[#bcff01]/45 hover:text-[#bcff01] ${FOCUS_RING}`}
                      >
                        + Mailbox
                      </button>
                    </div>
                  </div>

                  {/* DNS Health Grid */}
                  <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl border border-white/[0.06] bg-[#0a100f] p-2">
                    {(["mx", "spf", "dkim", "dmarc"] as const).map((rec) => {
                      const val = auth[rec] ?? "unknown";
                      const ok = val === "ok";
                      return ok ? (
                        <div
                          key={rec}
                          className="flex items-center justify-center gap-1 rounded-lg border border-[#bcff01]/25 bg-[#132218] py-1 font-mono text-[10.5px] font-medium uppercase text-[#c1ed38]"
                        >
                          <CheckCircle2
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{rec}</span>
                        </div>
                      ) : (
                        <button
                          key={rec}
                          type="button"
                          onClick={() => handleSetupDns(dom.id, rec)}
                          title={`Setup ${rec.toUpperCase()} record in Mailflare`}
                          className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-400/40 bg-[#2a2112] py-1 font-mono text-[10.5px] font-medium uppercase text-[#fde68a] transition-colors duration-150 hover:bg-amber-400 hover:text-[#050908] ${FOCUS_RING}`}
                        >
                          <span>Fix {rec}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Campaign Type Toggles */}
                  <div className="mt-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-[#b2c2bb]">
                      <Sparkles
                        className="h-3.5 w-3.5 text-[#bcff01]"
                        aria-hidden="true"
                      />
                      <span>Handled campaigns:</span>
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
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                              active
                                ? "border-[#bcff01]/50 bg-[#1a2e1f] text-[#bcff01] shadow-[0_0_12px_rgba(188,255,1,0.08)]"
                                : "border-white/[0.08] bg-[#0b100f] text-[#a7b8b1] hover:border-white/[0.2] hover:text-white"
                            } ${FOCUS_RING}`}
                          >
                            {active && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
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

        {/* Right Column (7/12): Custom Email Addresses Directory */}
        <section className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#0e1413]/95 p-4 backdrop-blur-md sm:p-5 xl:col-span-7">
          <div className="mb-3.5 flex flex-col gap-3 border-b border-white/[0.06] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Custom Email Addresses (Mailflare)
                </h2>
                <span className="rounded-md border border-white/[0.08] bg-[#161e1d] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#c8d6d0]">
                  {filteredMailboxes.length} of {mailboxes.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#a7b8b1]">
                Click any address to copy, or jump directly to its scoped Inbox
                conversations.
              </p>
            </div>

            <div className="relative w-full sm:w-60">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8b9892]"
              />
              <input
                id="mailbox-search"
                name="mailboxSearch"
                type="text"
                value={mailboxSearch}
                onChange={(e) => setMailboxSearch(e.target.value)}
                placeholder="Search email or name..."
                aria-label="Search custom mailboxes"
                className={`w-full rounded-xl border border-white/[0.09] bg-[#090e0d] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/50 focus:outline-none ${FOCUS_RING}`}
              />
            </div>
          </div>

          {/* Domain Filter Tabs */}
          {domains.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              {(["All", ...domains.map((d) => d.hostname)] as const).map(
                (host) => {
                  const active = domainFilter === host;
                  const count =
                    host === "All"
                      ? mailboxes.length
                      : mailboxes.filter((m) => m.hostname === host).length;
                  return (
                    <button
                      key={host}
                      type="button"
                      onClick={() => setDomainFilter(host)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                        active
                          ? "bg-[#1a2e1f] text-[#bcff01] ring-1 ring-[#bcff01]/40"
                          : "bg-[#151d1c] text-[#a7b8b1] hover:bg-[#1b2624] hover:text-white"
                      } ${FOCUS_RING}`}
                    >
                      <span className={host === "All" ? "" : "font-mono"}>
                        {host === "All" ? "All Domains" : host}
                      </span>
                      <span className="rounded bg-[#0b100f] px-1.5 py-0.2 font-mono text-[10px] text-[#b2c2bb]">
                        {count}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {loading ? (
              <div className="rounded-xl border border-white/[0.06] bg-[#111817] p-8 text-center text-xs text-[#a7b8b1]">
                Loading mailboxes from Mailflare...
              </div>
            ) : filteredMailboxes.length === 0 ? (
              <div className="flex flex-col items-center rounded-xl border border-white/[0.06] bg-[#111817] p-8 text-center">
                <Mail
                  className="h-7 w-7 text-[#4d9472]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-xs font-semibold text-white">
                  No matching mailboxes
                </p>
                <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
                  Clear the search filter or create a new custom mailbox on any
                  connected domain.
                </p>
              </div>
            ) : (
              filteredMailboxes.map((mb) => {
                const domainCampaigns = rules[mb.hostname] ?? [];
                const smtpInfo = mailboxSmtp[mb.address.toLowerCase()];
                const isCopied = copiedAddress === mb.address;
                const isRoomBridge = mb.hostname
                  .toLowerCase()
                  .includes("roombridge");

                return (
                  <article
                    key={mb.id}
                    className="group flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-[#121a19]/95 p-4 transition-all duration-150 hover:border-[#bcff01]/30 hover:bg-[#151f1d] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                            isRoomBridge
                              ? "border-[#bcff01]/30 bg-[#18291d] text-[#bcff01]"
                              : "border-[#38bdf8]/30 bg-[#10202b] text-[#7dd3fc]"
                          }`}
                        >
                          <Mail className="h-4 w-4" aria-hidden="true" />
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyAddress(mb.address)}
                              title={`Copy ${mb.address} (${mb.id})`}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md font-mono text-sm font-semibold text-white transition-colors duration-150 hover:text-[#bcff01] ${FOCUS_RING}`}
                            >
                              <span className="truncate">{mb.address}</span>
                              {isCopied ? (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-[#bcff01]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Copy
                                  className="h-3 w-3 shrink-0 text-[#8b9892] opacity-70 transition-opacity group-hover:opacity-100"
                                  aria-hidden="true"
                                />
                              )}
                            </button>

                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                mb.disabled
                                  ? "border-rose-400/35 bg-[#2a131a] text-rose-300"
                                  : "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full ${
                                  mb.disabled ? "bg-rose-400" : "bg-[#bcff01]"
                                }`}
                              />
                              {mb.disabled ? "Paused" : "Active"}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-[#a7b8b1]">
                            <span>{mb.displayName || mb.localPart}</span>
                            <span aria-hidden="true" className="text-[#54645e]">
                              ·
                            </span>
                            <span className="capitalize">{mb.type}</span>
                            {domainCampaigns.length > 0 ? (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-[#54645e]"
                                >
                                  ·
                                </span>
                                {domainCampaigns.map((c) => (
                                  <span
                                    key={c}
                                    className="rounded-md border border-[#38bdf8]/30 bg-[#10202b] px-2 py-0.5 text-[10.5px] font-medium text-[#7dd3fc]"
                                  >
                                    {c}
                                  </span>
                                ))}
                              </>
                            ) : (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-[#54645e]"
                                >
                                  ·
                                </span>
                                <span>All campaigns</span>
                              </>
                            )}
                            <span
                              aria-hidden="true"
                              className="text-[#54645e]"
                            >
                              ·
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                                smtpInfo?.configured
                                  ? "border-[#bcff01]/30 bg-[#142319] text-[#c1ed38]"
                                  : "border-amber-400/35 bg-[#2a2112] text-[#fde68a]"
                              }`}
                            >
                              {smtpInfo?.configured
                                ? `Gmail: ${smtpInfo.gmailAddress}`
                                : "No App Password"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 pl-11 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => openSmtpModalForMailbox(mb)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors duration-150 ${
                          smtpInfo?.configured
                            ? "border-white/[0.1] bg-[#16201e] text-[#c8d6d0] hover:border-[#bcff01]/45 hover:text-[#bcff01]"
                            : "border-amber-400/45 bg-[#2a2112] text-[#fde68a] hover:bg-amber-400 hover:text-[#050908]"
                        } ${FOCUS_RING}`}
                      >
                        <KeyRound className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {smtpInfo?.configured ? "SMTP" : "App Password"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/inbox?mailbox=${encodeURIComponent(mb.address)}`
                          )
                        }
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#bcff01]/35 bg-[#1a2e1f] px-3 py-1.5 text-[11.5px] font-semibold text-[#bcff01] transition-colors duration-150 hover:bg-[#bcff01] hover:text-[#050908] ${FOCUS_RING}`}
                      >
                        <span>Open in Inbox</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleMailboxDisabled(mb)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/[0.09] bg-[#171f1e] px-2.5 py-1.5 text-[11.5px] font-medium text-[#d8e3de] transition-colors duration-150 hover:border-[#9bd9b2]/45 hover:text-white ${FOCUS_RING}`}
                      >
                        <Power className="h-3 w-3" aria-hidden="true" />
                        <span>{mb.disabled ? "Enable" : "Pause"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteMailbox(mb)}
                        aria-label={`Delete mailbox ${mb.address}`}
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-[#171f1e] text-[#a7b8b1] transition-colors duration-150 hover:border-rose-400/45 hover:bg-[#2a131a] hover:text-rose-300 ${FOCUS_RING}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Create Custom Email Modal */}
      {createEmailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create custom email in Mailflare"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateCustomEmail}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/25 bg-[#111918] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Create Custom Email Mailbox
              </h2>
              <button
                type="button"
                onClick={() => setCreateEmailOpen(false)}
                aria-label="Close modal"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#a7b8b1] hover:bg-white/[0.08] hover:text-white ${FOCUS_RING}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-[#b2c2bb]">
                  Select Authenticated Domain
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {domains.map((dom) => (
                    <button
                      key={dom.id}
                      type="button"
                      onClick={() => setSelectedDomainId(dom.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                        selectedDomainId === dom.id
                          ? "border-[#bcff01]/50 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.08] bg-[#0b100f] text-[#cdd7d3] hover:border-white/[0.18]"
                      } ${FOCUS_RING}`}
                    >
                      <span className="font-mono font-semibold">
                        @{dom.hostname}
                      </span>
                      <span className="text-[11px] text-[#a7b8b1]">
                        {(rules[dom.hostname] ?? []).join(", ") ||
                          "All campaigns"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-email-prefix"
                  className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
                >
                  Email Prefix (before @)
                </label>
                <div className="flex items-center rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 focus-within:border-[#bcff01]/55">
                  <input
                    id="custom-email-prefix"
                    name="localPart"
                    type="text"
                    required
                    value={localPart}
                    onChange={(e) => setLocalPart(e.target.value)}
                    placeholder="e.g. outreach"
                    className="min-w-0 flex-1 bg-transparent font-mono text-[#eef2f0] placeholder:text-[#7c8c86] focus:outline-none"
                  />
                  <span className="font-mono text-[#a7b8b1]">
                    @{selectedDomainObj?.hostname ?? "domain"}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-email-display"
                  className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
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
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0a100f] p-3 text-[11px] leading-relaxed text-[#a7b8b1]">
                <strong className="text-[#9bd9b2]">Step 1 of 2:</strong> This
                creates the mailbox in Mailflare so it can receive Gmail&apos;s
                verification code. Right after creating, link your Gmail App
                Password in Step 2.
              </div>

              {createError && (
                <p className="rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-1.5 text-[11px] text-rose-200">
                  {createError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateEmailOpen(false)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs text-[#a7b8b1] hover:text-white ${FOCUS_RING}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`cursor-pointer rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleConnectDomain}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/25 bg-[#111918] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Connect Domain to Mailflare
              </h2>
              <button
                type="button"
                onClick={() => setConnectDomainOpen(false)}
                aria-label="Close modal"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#a7b8b1] hover:bg-white/[0.08] hover:text-white ${FOCUS_RING}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-3 text-xs text-[#b2c2bb]">
              Mailflare automatically provisions Cloudflare routing &amp; sending
              records for domains in your Cloudflare zone.
            </p>

            <label
              htmlFor="connect-domain-input"
              className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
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
              className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-xs text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
            />

            {domainError && (
              <p className="mt-2 rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-1.5 text-[11px] text-rose-200">
                {domainError}
              </p>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConnectDomainOpen(false)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs text-[#a7b8b1] hover:text-white ${FOCUS_RING}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`cursor-pointer rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
              >
                {submitting ? "Connecting..." : "Connect Domain"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Per-Mailbox Google App Password Modal */}
      {smtpModalMailbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configure Google App Password SMTP"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveMailboxSmtp}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/25 bg-[#111918] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Google App Password SMTP
                </h2>
                <p className="font-mono text-[11px] text-[#bcff01]">
                  {smtpModalMailbox.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSmtpModalMailbox(null);
                  setSmtpJustCreated(false);
                }}
                aria-label="Close modal"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#a7b8b1] hover:bg-white/[0.08] hover:text-white ${FOCUS_RING}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {smtpJustCreated && (
              <div className="mb-3 rounded-xl border border-[#bcff01]/35 bg-[#142419] p-3 text-[11px] leading-relaxed text-[#d7f5be]">
                <p className="font-semibold text-[#bcff01]">
                  Step 2 of 2: Mailbox created on Mailflare!
                </p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[#cde3be]">
                  <li>
                    In Gmail <strong>Settings → Accounts → Send mail as</strong>
                    , add{" "}
                    <code className="text-white">
                      {smtpModalMailbox.address}
                    </code>{" "}
                    using <code className="text-white">smtp.gmail.com:587</code>.
                  </li>
                  <li>
                    Open{" "}
                    <a
                      href={integration?.baseUrl ?? "https://mail.devsohail.tech"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-white"
                    >
                      Mailflare Webmail
                    </a>{" "}
                    to confirm Google&apos;s verification code.
                  </li>
                  <li>
                    Save your Gmail &amp; 16-char App Password below (or click{" "}
                    <strong>Later</strong> and add it from the mailbox card).
                  </li>
                </ol>
              </div>
            )}

            <p className="mb-3 text-[11.5px] leading-relaxed text-[#a7b8b1]">
              Emails sent from{" "}
              <strong className="text-white">{smtpModalMailbox.address}</strong>{" "}
              will authenticate through{" "}
              <code className="text-[#7dd3fc]">smtp.gmail.com:587</code> using
              this Google account&apos;s App Password. Mailflare keeps receiving
              replies automatically.
            </p>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <label
                  htmlFor="smtp-gmail-input"
                  className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
                >
                  Gmail Account Username
                </label>
                <input
                  id="smtp-gmail-input"
                  type="email"
                  required
                  value={smtpGmail}
                  onChange={(e) => setSmtpGmail(e.target.value)}
                  placeholder="e.g. sohailshabbir0347@gmail.com"
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              <div>
                <label
                  htmlFor="smtp-app-password"
                  className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#b2c2bb]"
                >
                  <span>16-Character Google App Password</span>
                  {mailboxSmtp[smtpModalMailbox.address.toLowerCase()]
                    ?.configured && (
                    <span className="text-[#bcff01]">Saved</span>
                  )}
                </label>
                <input
                  id="smtp-app-password"
                  type="password"
                  required={
                    !mailboxSmtp[smtpModalMailbox.address.toLowerCase()]
                      ?.configured
                  }
                  value={smtpPassword}
                  onChange={(e) => setSmtpPassword(e.target.value)}
                  placeholder={
                    mailboxSmtp[smtpModalMailbox.address.toLowerCase()]
                      ?.configured
                      ? "Leave blank to keep saved password"
                      : "xxxx xxxx xxxx xxxx"
                  }
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              <div>
                <label
                  htmlFor="smtp-sender-name"
                  className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
                >
                  From Display Name (optional)
                </label>
                <input
                  id="smtp-sender-name"
                  type="text"
                  value={smtpSenderName}
                  onChange={(e) => setSmtpSenderName(e.target.value)}
                  placeholder="e.g. Sohail Shabbir"
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              {smtpError && (
                <p className="rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-2 text-[11px] text-rose-200">
                  {smtpError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              {mailboxSmtp[smtpModalMailbox.address.toLowerCase()]
                ?.configured ? (
                <button
                  type="button"
                  onClick={handleRemoveMailboxSmtp}
                  disabled={submitting}
                  className={`cursor-pointer rounded-lg border border-rose-400/30 bg-[#2a131a] px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20 ${FOCUS_RING}`}
                >
                  Disconnect
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSmtpModalMailbox(null);
                    setSmtpJustCreated(false);
                  }}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs text-[#a7b8b1] hover:text-white ${FOCUS_RING}`}
                >
                  {smtpJustCreated ? "Later" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`cursor-pointer rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
                >
                  {submitting ? "Verifying..." : "Verify & Save"}
                </button>
              </div>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveIntegrationKeys}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/25 bg-[#111918] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Mailflare API Keys &amp; Webhook
              </h2>
              <button
                type="button"
                onClick={() => setKeysModalOpen(false)}
                aria-label="Close modal"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#a7b8b1] hover:bg-white/[0.08] hover:text-white ${FOCUS_RING}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="rounded-xl border border-white/[0.08] bg-[#090e0d] p-3">
                <span className="text-[11px] font-medium text-[#a7b8b1]">
                  Inbound Webhook Endpoint (paste in Mailflare Admin → Webhooks)
                </span>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-[11px] text-[#bcff01]">
                    {publicWebhookUrl}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    aria-label="Copy webhook endpoint"
                    className={`shrink-0 cursor-pointer rounded-md border border-white/[0.12] bg-[#16201e] px-2 py-1 text-[10.5px] text-[#d8e3de] hover:text-white ${FOCUS_RING}`}
                  >
                    {copiedWebhook ? (
                      <Check
                        className="h-3 w-3 text-[#bcff01]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="mf-base-url"
                  className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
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
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              <div>
                <label
                  htmlFor="mf-personal-key"
                  className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#b2c2bb]"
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
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              <div>
                <label
                  htmlFor="mf-webhook-secret"
                  className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#b2c2bb]"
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
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>

              <div>
                <label
                  htmlFor="mf-admin-key"
                  className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#b2c2bb]"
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
                  className={`w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2 font-mono text-[#eef2f0] focus:border-[#bcff01]/55 focus:outline-none ${FOCUS_RING}`}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setKeysModalOpen(false)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs text-[#a7b8b1] hover:text-white ${FOCUS_RING}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`cursor-pointer rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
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
