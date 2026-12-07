"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  ShieldCheck,
  UserCheck,
  Briefcase,
  Headphones,
  Plus,
  Search,
  Check,
  X,
  Mail,
  CheckSquare,
  Trash2,
  ChevronDown,
  ClipboardList,
  Send,
  Copy,
  Megaphone,
  LayoutGrid,
  AlertTriangle,
} from "lucide-react";
import { DEFAULT_CAMPAIGN_TYPES } from "@/config/inbox";
import {
  ASSIGNABLE_PAGE_OPTIONS,
  ROLE_DEFINITIONS,
} from "@/config/users";
import { useWorkspace } from "@/components/layout/WorkspaceContext";
import { SectionSkeleton, Spinner } from "@/components/ui/LoadingState";
import type {
  NavSectionId,
  UserAccountStatus,
  UserRole,
  WorkspaceUser,
} from "@/types";

interface UserSummary {
  total: number;
  admins: number;
  managers: number;
  sdrs: number;
  active: number;
  openTasks: number;
}

const ROLE_OPTIONS: UserRole[] = ["Admin", "Manager", "SDR"];
const STATUS_OPTIONS: UserAccountStatus[] = ["Active", "Invited", "Suspended"];

const MATRIX_ROWS: {
  label: string;
  key: keyof (typeof ROLE_DEFINITIONS)["Admin"]["capabilities"];
}[] = [
  { label: "Inbox Replies & AI Drafts", key: "inbox" },
  { label: "Meetings Booking & Tracking", key: "meetings" },
  { label: "Leads, Queue & Tag Activity", key: "leadsActivity" },
  { label: "Update Assigned Tasks", key: "taskExecution" },
  { label: "Assign & Reassign Team Tasks", key: "taskAssignment" },
  { label: "Campaigns & Analytics Reports", key: "analyticsAndReports" },
  { label: "Users, Mailboxes & Settings", key: "usersAndSettings" },
];

const STATUS_BADGE: Record<UserAccountStatus, string> = {
  Active: "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]",
  Invited: "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]",
  Suspended: "border-rose-400/35 bg-[#2a131a] text-[#fda4af]",
};

export function UsersPageView() {
  const router = useRouter();
  const { activeUser, refreshWorkspaceUsers, navigateTo } = useWorkspace();

  const [users, setUsers] = useState<WorkspaceUser[]>([]);
  const [mailboxes, setMailboxes] = useState<string[]>([
    "contact@devsohail.tech",
    "support@roombridge.site",
  ]);
  const [campaigns, setCampaigns] = useState<string[]>([
    ...DEFAULT_CAMPAIGN_TYPES,
  ]);
  const [summary, setSummary] = useState<UserSummary>({
    total: 0,
    admins: 0,
    managers: 0,
    sdrs: 0,
    active: 0,
    openTasks: 0,
  });
  const [taskCountsByUser, setTaskCountsByUser] = useState<
    Record<string, { open: number; done: number }>
  >({});
  const [loading, setLoading] = useState(true);

  const [roleFilter, setRoleFilter] = useState<"All" | UserRole>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [openRoleMenuUserId, setOpenRoleMenuUserId] = useState<string | null>(
    null
  );
  const [openStatusMenuUserId, setOpenStatusMenuUserId] = useState<
    string | null
  >(null);
  const [resendingUserId, setResendingUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    tone: "success" | "error";
  } | null>(null);

  // Latest generated invite feedback banner (allows manual copy fallback)
  const [lastInviteResult, setLastInviteResult] = useState<{
    email: string;
    inviteUrl: string;
    sent: boolean;
    error?: string;
  } | null>(null);
  const [copiedInviteUrl, setCopiedInviteUrl] = useState(false);

  // Add / Invite User Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("SDR");
  const [newMailboxes, setNewMailboxes] = useState<string[]>([
    "contact@devsohail.tech",
  ]);
  const [newCampaigns, setNewCampaigns] = useState<string[]>([
    "Software Services",
  ]);
  const [newSections, setNewSections] = useState<NavSectionId[]>(() => [
    ...ROLE_DEFINITIONS.SDR.allowedSections,
  ]);
  const [inviteFromMailbox, setInviteFromMailbox] = useState(
    "contact@devsohail.tech"
  );
  const [sendInviteEmail, setSendInviteEmail] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (
    text: string,
    tone: "success" | "error" = "success"
  ) => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/users", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/leads", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([usersData, leadsData]) => {
        if (cancelled) return;
        if (usersData) {
          if (Array.isArray(usersData.users)) setUsers(usersData.users);
          if (usersData.summary) setSummary(usersData.summary);
          if (usersData.taskCountsByUser) {
            setTaskCountsByUser(usersData.taskCountsByUser);
          }
        }
        if (leadsData) {
          if (
            Array.isArray(leadsData.mailboxes) &&
            leadsData.mailboxes.length > 0
          ) {
            setMailboxes(leadsData.mailboxes);
            setInviteFromMailbox(leadsData.mailboxes[0]);
          }
          if (
            Array.isArray(leadsData.availableCampaigns) &&
            leadsData.availableCampaigns.length > 0
          ) {
            setCampaigns(leadsData.availableCampaigns);
          }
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAddOpen(false);
        setOpenRoleMenuUserId(null);
        setOpenStatusMenuUserId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const applyPayload = (data: {
    users?: WorkspaceUser[];
    summary?: UserSummary;
    taskCountsByUser?: Record<string, { open: number; done: number }>;
  }) => {
    if (Array.isArray(data.users)) setUsers(data.users);
    if (data.summary) setSummary(data.summary);
    if (data.taskCountsByUser) setTaskCountsByUser(data.taskCountsByUser);
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "All" && u.role !== roleFilter) return false;
      if (q) {
        const hay =
          `${u.name} ${u.email} ${u.title} ${u.role} ${(u.allowedCampaigns ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, searchQuery]);

  const handleSelectRolePreset = (role: UserRole) => {
    setNewRole(role);
    setNewSections([...ROLE_DEFINITIONS[role].allowedSections]);
    if (role === "Admin") {
      setNewCampaigns([...campaigns]);
    }
  };

  const toggleItem = <T extends string>(
    list: T[],
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    value: T
  ) => {
    setter(
      list.includes(value)
        ? list.filter((x) => x !== value)
        : [...list, value]
    );
  };

  const handleUpdateUser = async (
    userId: string,
    patch: { role?: UserRole; status?: UserAccountStatus }
  ) => {
    setOpenRoleMenuUserId(null);
    setOpenStatusMenuUserId(null);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to update user", "error");
        return;
      }
      applyPayload(data);
      await refreshWorkspaceUsers();
      showToast("User permissions updated");
    } catch {
      showToast("Failed to update user", "error");
    }
  };

  const handleResendInvite = async (u: WorkspaceUser) => {
    setResendingUserId(u.id);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(u.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resendInvite: true,
          fromMailbox: inviteFromMailbox,
        }),
      });
      const data = (await res.json()) as {
        users?: WorkspaceUser[];
        summary?: UserSummary;
        taskCountsByUser?: Record<string, { open: number; done: number }>;
        inviteUrl?: string;
        emailDelivery?: { sent: boolean; error?: string };
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error ?? "Could not resend invite", "error");
        return;
      }
      applyPayload(data);
      if (data.inviteUrl) {
        setLastInviteResult({
          email: u.email,
          inviteUrl: data.inviteUrl,
          sent: Boolean(data.emailDelivery?.sent),
          error: data.emailDelivery?.error,
        });
      }
      showToast(
        data.emailDelivery?.sent
          ? `Invite emailed to ${u.email}`
          : "Invite link refreshed (copy below)",
        data.emailDelivery?.sent ? "success" : "error"
      );
    } catch {
      showToast("Network error resending invite", "error");
    } finally {
      setResendingUserId(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to remove user", "error");
        return;
      }
      applyPayload(data);
      await refreshWorkspaceUsers();
      showToast("User removed");
    } catch {
      showToast("Failed to remove user", "error");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim() || !newEmail.trim()) {
      setFormError("Full name and work email are required.");
      return;
    }
    if (newSections.length === 0) {
      setFormError("Select at least one allowed page for this user.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          title: newTitle.trim(),
          role: newRole,
          assignedMailboxes: newMailboxes,
          allowedCampaigns: newCampaigns,
          allowedSections: newSections,
          fromMailbox: inviteFromMailbox,
          sendInvite: sendInviteEmail,
        }),
      });
      const data = (await res.json()) as {
        users?: WorkspaceUser[];
        summary?: UserSummary;
        taskCountsByUser?: Record<string, { open: number; done: number }>;
        inviteUrl?: string;
        emailDelivery?: { sent: boolean; error?: string };
        error?: string;
      };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to create user");
        return;
      }

      applyPayload(data);
      await refreshWorkspaceUsers();
      if (data.inviteUrl) {
        setLastInviteResult({
          email: newEmail.trim().toLowerCase(),
          inviteUrl: data.inviteUrl,
          sent: Boolean(data.emailDelivery?.sent),
          error: data.emailDelivery?.error,
        });
      }

      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewTitle("");
      handleSelectRolePreset("SDR");
      showToast(
        data.emailDelivery?.sent
          ? `Invitation emailed to ${newEmail.trim()}`
          : "User invited (check Mailflare delivery note below)",
        data.emailDelivery?.sent || !sendInviteEmail ? "success" : "error"
      );
    } catch {
      setFormError("Network error while creating user.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!lastInviteResult?.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(lastInviteResult.inviteUrl);
      setCopiedInviteUrl(true);
      setTimeout(() => setCopiedInviteUrl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const kpiCards = [
    {
      id: "All" as const,
      label: "Team Members",
      value: summary.total,
      detail: `${summary.active} active seats`,
      icon: Users,
      accent: "text-white",
      iconBg: "bg-[#1a2221] text-[#9bd9b2]",
    },
    {
      id: "Admin" as const,
      label: "Admins",
      value: summary.admins,
      detail: "Full workspace & invite control",
      icon: ShieldCheck,
      accent: "text-[#bcff01]",
      iconBg: "bg-[#1a2e1f] text-[#bcff01]",
    },
    {
      id: "Manager" as const,
      label: "Managers",
      value: summary.managers,
      detail: "Task assignment & reporting",
      icon: Briefcase,
      accent: "text-[#38bdf8]",
      iconBg: "bg-[#11222e] text-[#38bdf8]",
    },
    {
      id: "SDR" as const,
      label: "SDRs",
      value: summary.sdrs,
      detail: "Scoped Inbox, Meetings & Leads",
      icon: Headphones,
      accent: "text-[#fbbf24]",
      iconBg: "bg-[#2a2112] text-[#fbbf24]",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1560px] pl-16 pr-4 pb-10 sm:pl-20 sm:pr-7">
      {/* Header */}
      <header className="mb-4 rounded-2xl border border-white/[0.08] bg-[#0e1514]/95 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-balance text-white sm:text-2xl">
                Users, Email Invites &amp; Permissions
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${ROLE_DEFINITIONS[activeUser.role].badgeClasses}`}
              >
                Signed in: {activeUser.name} ({activeUser.role})
              </span>
            </div>
            <p className="mt-1 text-xs text-pretty text-[#a7b8b1]">
              Invite teammates via email link, assign which lead campaigns they
              manage, and control exact page access per user.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {toast && (
              <span
                role="status"
                aria-live="polite"
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] ${
                  toast.tone === "error"
                    ? "border-rose-400/40 bg-[#2a131a] text-rose-200"
                    : "border-[#bcff01]/40 bg-[#192b1e] text-[#bcff01]"
                }`}
              >
                {toast.text}
              </span>
            )}
            <button
              type="button"
              onClick={() => navigateTo("tasks")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#131b1a] px-3 py-2 text-xs font-medium text-[#d8e3de] transition-colors hover:border-[#9bd9b2]/45 hover:text-white"
            >
              <ClipboardList className="size-3.5 text-[#7dd3fc]" aria-hidden="true" />
              <span>Task Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setAddOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] transition-colors hover:bg-[#bcff01]"
            >
              <Plus className="size-3.5" strokeWidth={2.3} aria-hidden="true" />
              <span>Invite Member</span>
            </button>
          </div>
        </div>
      </header>

      {/* Recent Invite Dispatch Banner */}
      {lastInviteResult && (
        <div
          className={`mb-4 flex flex-col justify-between gap-3 rounded-2xl border p-3.5 text-xs sm:flex-row sm:items-center ${
            lastInviteResult.sent
              ? "border-[#bcff01]/35 bg-[#132219]"
              : "border-amber-400/35 bg-[#1f1a10]"
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              {lastInviteResult.sent ? (
                <Send className="size-3.5 shrink-0 text-[#bcff01]" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className="size-3.5 shrink-0 text-[#fbbf24]"
                  aria-hidden="true"
                />
              )}
              <p className="font-semibold text-white">
                {lastInviteResult.sent
                  ? `Invite email sent to ${lastInviteResult.email}`
                  : `Invite created for ${lastInviteResult.email} (email dispatch failed)`}
              </p>
            </div>
            {lastInviteResult.error && (
              <p className="text-[11px] text-[#fde68a]">
                Mailflare note: {lastInviteResult.error}
              </p>
            )}
            <p className="truncate font-mono text-[11px] text-[#9bd9b2]">
              {lastInviteResult.inviteUrl}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.15] bg-[#0b100f] px-3 py-1.5 text-[11px] font-medium text-white hover:border-[#bcff01]/45"
            >
              {copiedInviteUrl ? (
                <>
                  <Check className="size-3 text-[#bcff01]" aria-hidden="true" />
                  <span>Copied Link</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" aria-hidden="true" />
                  <span>Copy Invite Link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setLastInviteResult(null)}
              aria-label="Dismiss invite banner"
              className="cursor-pointer rounded-lg p-1.5 text-[#a7b8b1] hover:text-white"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <SectionSkeleton cards={4} rows={4} />
      ) : (
        <>
          {/* KPI Role Summary Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              const selected = roleFilter === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() =>
                    setRoleFilter((prev) =>
                      prev === card.id ? "All" : card.id
                    )
                  }
                  className={`flex cursor-pointer items-start justify-between rounded-2xl border bg-[#111717]/95 p-4 text-left transition-colors hover:bg-[#151d1c] ${
                    selected ? "border-[#bcff01]/45" : "border-white/[0.07]"
                  }`}
                >
                  <div>
                    <span className="text-xs font-medium text-[#b2c2bb]">
                      {card.label}
                    </span>
                    <p
                      className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${card.accent}`}
                    >
                      {card.value}
                    </p>
                    <p className="mt-1 text-[11.5px] text-[#a7b8b1]">
                      {card.detail}
                    </p>
                  </div>
                  <div
                    className={`flex size-10 items-center justify-center rounded-xl border border-white/[0.07] ${card.iconBg}`}
                  >
                    <Icon className="size-4.5" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Role Access Matrix */}
          <section className="mt-4 rounded-2xl border border-white/[0.07] bg-[#0e1413]/95 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="size-4 text-[#bcff01]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">
                  Default Role Capabilities (Customizable Per User)
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#9eb0a9]">
                Per-user campaign &amp; page overrides supported
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] text-[#a7b8b1]">
                    <th className="py-2 pr-4 font-medium">Workspace Area</th>
                    {ROLE_OPTIONS.map((r) => (
                      <th key={r} className="px-3 py-2 text-center font-medium">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[10px] ${ROLE_DEFINITIONS[r].badgeClasses}`}
                        >
                          {r}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {MATRIX_ROWS.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 pr-4 text-[#d6e2dc]">{row.label}</td>
                      {ROLE_OPTIONS.map((r) => {
                        const allowed = ROLE_DEFINITIONS[r].capabilities[row.key];
                        return (
                          <td key={r} className="px-3 py-2 text-center">
                            {allowed ? (
                              <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#1a2e1f] text-[#bcff01]">
                                <Check className="size-3" aria-hidden="true" />
                              </span>
                            ) : (
                              <span className="inline-flex size-5 items-center justify-center rounded-full bg-white/[0.04] text-[#6d7c76]">
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Filters Toolbar */}
          <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-white/[0.07] bg-[#111717]/90 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", "Admin", "Manager", "SDR"] as const).map((r) => {
                const active = roleFilter === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#2a4c3c]/75 text-[#bcff01] ring-1 ring-[#bcff01]/35"
                        : "bg-[#171f1e] text-[#a7b8b1] hover:bg-[#1d2725] hover:text-white"
                    }`}
                  >
                    {r === "All" ? "All members" : `${r}s`}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#8b9892]"
              />
              <input
                id="users-search"
                name="usersSearch"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, campaign..."
                aria-label="Search workspace users"
                className="w-full rounded-xl border border-white/[0.09] bg-[#0b100f] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#7c8c86] focus:border-[#bcff01]/45 focus:outline-none"
              />
            </div>
          </div>

          {/* Users Directory */}
          <div className="mt-3.5 flex flex-col gap-2.5">
            {filteredUsers.map((u) => {
              const counts = taskCountsByUser[u.id] ?? { open: 0, done: 0 };
              const isCurrentActive = u.id === activeUser.id;
              const isResending = resendingUserId === u.id;
              return (
                <article
                  key={u.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-[#111717]/95 p-4 transition-colors xl:flex-row xl:items-center xl:justify-between ${
                    isCurrentActive
                      ? "border-[#bcff01]/35"
                      : "border-white/[0.07] hover:border-white/[0.15]"
                  }`}
                >
                  {/* Left: Identity & Scopes */}
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${u.avatarTone}`}
                    >
                      {u.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          {u.name}
                        </h3>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${ROLE_DEFINITIONS[u.role].badgeClasses}`}
                        >
                          {u.role}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${STATUS_BADGE[u.status]}`}
                        >
                          {u.status}
                        </span>
                        {u.hasPassword ? (
                          <span className="rounded-md border border-white/[0.08] bg-[#161e1d] px-2 py-0.5 font-mono text-[10px] text-[#9bd9b2]">
                            Password Set
                          </span>
                        ) : (
                          <span className="rounded-md border border-amber-400/30 bg-[#2a2112] px-2 py-0.5 font-mono text-[10px] text-[#fde68a]">
                            Pending Setup
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#a7b8b1]">
                        <span>{u.title}</span>
                        <span className="text-[#54645e]">·</span>
                        <span className="font-mono text-[11px] text-[#c8d6d0]">
                          {u.email}
                        </span>
                        <span className="text-[#54645e]">·</span>
                        <span className="font-mono text-[11px] text-[#9bd9b2] tabular-nums">
                          {counts.open} open / {counts.done} done tasks
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        {u.allowedCampaigns && u.allowedCampaigns.length > 0 ? (
                          u.allowedCampaigns.map((camp) => (
                            <span
                              key={camp}
                              className="inline-flex items-center gap-1 rounded-md border border-[#38bdf8]/30 bg-[#10202b] px-2 py-0.5 text-[#7dd3fc]"
                            >
                              <Megaphone className="size-2.5" aria-hidden="true" />
                              {camp}
                            </span>
                          ))
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#161e1d] px-2 py-0.5 text-[#c8d6d0]">
                            <Megaphone className="size-2.5" aria-hidden="true" />
                            All Campaigns
                          </span>
                        )}

                        {u.allowedSections && u.allowedSections.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0b100f] px-2 py-0.5 font-mono text-[#a7b8b1]">
                            <LayoutGrid className="size-2.5" aria-hidden="true" />
                            {u.allowedSections.length} pages:{" "}
                            {u.allowedSections.slice(0, 4).join(", ")}
                            {u.allowedSections.length > 4 ? "..." : ""}
                          </span>
                        )}

                        {u.assignedMailboxes.map((mb) => (
                          <span
                            key={mb}
                            className="inline-flex items-center gap-1 rounded-md border border-white/[0.06] bg-[#0b100f] px-2 py-0.5 font-mono text-[#9bd9b2]"
                          >
                            <Mail className="size-2.5" aria-hidden="true" />
                            {mb}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
                    {(!u.hasPassword || u.status === "Invited") && (
                      <button
                        type="button"
                        disabled={isResending}
                        onClick={() => handleResendInvite(u)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#38bdf8]/35 bg-[#10202b] px-2.5 py-1.5 text-[11px] font-medium text-[#7dd3fc] transition-colors hover:bg-[#38bdf8] hover:text-[#050908] disabled:opacity-60"
                      >
                        {isResending ? (
                          <Spinner className="size-3" />
                        ) : (
                          <Send className="size-3" aria-hidden="true" />
                        )}
                        <span>
                          {isResending ? "Sending..." : "Send Invite"}
                        </span>
                      </button>
                    )}

                    {/* Role Selector */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenRoleMenuUserId((prev) =>
                            prev === u.id ? null : u.id
                          );
                          setOpenStatusMenuUserId(null);
                        }}
                        aria-label={`Change role for ${u.name}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0b100f] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] hover:border-[#9bd9b2]/35"
                      >
                        <span>Role: {u.role}</span>
                        <ChevronDown className="size-3 text-[#8b9892]" />
                      </button>
                      {openRoleMenuUserId === u.id && (
                        <div className="absolute right-0 z-30 mt-1 w-36 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                          {ROLE_OPTIONS.map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() =>
                                handleUpdateUser(u.id, { role: r })
                              }
                              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                                u.role === r
                                  ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                                  : "text-[#cdd7d3] hover:bg-[#17201e]"
                              }`}
                            >
                              <span>{r}</span>
                              {u.role === r && <Check className="size-3" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Status Selector */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenStatusMenuUserId((prev) =>
                            prev === u.id ? null : u.id
                          );
                          setOpenRoleMenuUserId(null);
                        }}
                        aria-label={`Change status for ${u.name}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0b100f] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] hover:border-[#9bd9b2]/35"
                      >
                        <span>{u.status}</span>
                        <ChevronDown className="size-3 text-[#8b9892]" />
                      </button>
                      {openStatusMenuUserId === u.id && (
                        <div className="absolute right-0 z-30 mt-1 w-36 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                          {STATUS_OPTIONS.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                handleUpdateUser(u.id, { status: st })
                              }
                              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                                u.status === st
                                  ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                                  : "text-[#cdd7d3] hover:bg-[#17201e]"
                              }`}
                            >
                              <span>{st}</span>
                              {u.status === st && <Check className="size-3" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/tasks?assigneeId=${encodeURIComponent(u.id)}&new=1`
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#bcff01]/35 bg-[#1a2e1f] px-2.5 py-1.5 text-[11px] font-medium text-[#bcff01] transition-colors hover:bg-[#bcff01] hover:text-[#050908]"
                    >
                      <CheckSquare className="size-3" aria-hidden="true" />
                      <span>Assign Task</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteUser(u.id)}
                      aria-label={`Remove ${u.name}`}
                      className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#171f1e] text-[#a7b8b1] transition-colors hover:border-rose-400/40 hover:text-rose-400"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Invite Member Modal with Campaign & Page Permissions */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Invite workspace member"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateUser}
            className="my-auto w-full max-w-xl rounded-2xl border border-[#9bd9b2]/25 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Invite Team Member &amp; Configure Access
                </h2>
                <p className="text-[11px] text-[#a7b8b1]">
                  Sends a 48-hour account activation link via Mailflare.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-[#a7b8b1] hover:bg-white/[0.07] hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex max-h-[72dvh] flex-col gap-3.5 overflow-y-auto pr-1 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-user-name"
                    className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
                  >
                    Full Name
                  </label>
                  <input
                    id="new-user-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full rounded-xl border border-white/[0.09] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-user-email"
                    className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
                  >
                    Work Email (Invite Destination)
                  </label>
                  <input
                    id="new-user-email"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="ayesha@devsohail.tech"
                    className="w-full rounded-xl border border-white/[0.09] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/50 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-user-title"
                  className="mb-1 block text-[11px] font-medium text-[#b2c2bb]"
                >
                  Job Title
                </label>
                <input
                  id="new-user-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Outbound SDR · Software Services"
                  className="w-full rounded-xl border border-white/[0.09] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/50 focus:outline-none"
                />
              </div>

              {/* Role Preset */}
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-[#b2c2bb]">
                  Role Preset
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleSelectRolePreset(r)}
                      className={`cursor-pointer rounded-xl border px-3 py-2 font-semibold transition-colors ${
                        newRole === r
                          ? "border-[#bcff01]/50 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.08] bg-[#0b100f] text-[#a7b8b1] hover:text-white"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10.5px] text-[#9eb0a9]">
                  {ROLE_DEFINITIONS[newRole].tagline}
                </p>
              </div>

              {/* Allowed Lead Campaigns */}
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-[#b2c2bb]">
                  Lead Campaigns This User Can Handle
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {campaigns.map((camp) => {
                    const checked = newCampaigns.includes(camp);
                    return (
                      <button
                        key={camp}
                        type="button"
                        onClick={() =>
                          toggleItem(newCampaigns, setNewCampaigns, camp)
                        }
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                          checked
                            ? "border-[#38bdf8]/45 bg-[#10202b] text-[#7dd3fc]"
                            : "border-white/[0.08] bg-[#0b100f] text-[#a7b8b1]"
                        }`}
                      >
                        {checked && <Check className="size-3" aria-hidden="true" />}
                        <span>{camp}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[10.5px] text-[#8fa19a]">
                  Leave unselected to allow all campaigns. Selected campaigns
                  restrict Inbox, Leads, Meetings, and Dashboard views.
                </p>
              </div>

              {/* Allowed Workspace Pages */}
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-[#b2c2bb]">
                  Allowed Pages ({newSections.length} selected)
                </span>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {ASSIGNABLE_PAGE_OPTIONS.map((pg) => {
                    const checked = newSections.includes(pg.id);
                    return (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() =>
                          toggleItem(newSections, setNewSections, pg.id)
                        }
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] ${
                          checked
                            ? "border-[#bcff01]/40 bg-[#18291d] text-[#c1ed38]"
                            : "border-white/[0.07] bg-[#0b100f] text-[#9eb0a9]"
                        }`}
                      >
                        <span className="truncate">{pg.label}</span>
                        {checked && (
                          <Check className="size-3 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Assigned Mailboxes */}
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-[#b2c2bb]">
                  Assigned Mailboxes
                </span>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {mailboxes.map((mb) => {
                    const checked = newMailboxes.includes(mb);
                    return (
                      <button
                        key={mb}
                        type="button"
                        onClick={() =>
                          toggleItem(newMailboxes, setNewMailboxes, mb)
                        }
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] ${
                          checked
                            ? "border-[#bcff01]/40 bg-[#18291d] text-[#c1ed38]"
                            : "border-white/[0.07] bg-[#0b100f] text-[#9eb0a9]"
                        }`}
                      >
                        <span className="truncate">{mb}</span>
                        {checked && (
                          <Check className="size-3 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Email Invite Delivery Toggle */}
              <div className="rounded-xl border border-white/[0.08] bg-[#0b100f] p-3">
                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="font-medium text-white">
                    Email invite link via Mailflare
                  </span>
                  <input
                    type="checkbox"
                    checked={sendInviteEmail}
                    onChange={(e) => setSendInviteEmail(e.target.checked)}
                    className="size-4 accent-[#bcff01]"
                  />
                </label>
                {sendInviteEmail && (
                  <div className="mt-2">
                    <label
                      htmlFor="invite-sender-mb"
                      className="mb-1 block text-[10.5px] text-[#9eb0a9]"
                    >
                      Send invitation email from
                    </label>
                    <select
                      id="invite-sender-mb"
                      value={inviteFromMailbox}
                      onChange={(e) => setInviteFromMailbox(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.09] bg-[#111717] px-2.5 py-1.5 font-mono text-[11px] text-[#eef2f0]"
                    >
                      {mailboxes.map((mb) => (
                        <option key={mb} value={mb}>
                          {mb}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-2 text-[11px] text-rose-200"
                >
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="cursor-pointer rounded-lg px-3 py-1.5 text-xs text-[#a7b8b1] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Spinner className="size-3.5" />}
                <span>
                  {submitting
                    ? "Inviting..."
                    : sendInviteEmail
                      ? "Create & Send Invite"
                      : "Create Member"}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
