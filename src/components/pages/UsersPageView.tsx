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
  Eye,
  ChevronDown,
  ClipboardList,
} from "lucide-react";
import { INBOX_MAILBOX_FILTERS } from "@/config/inbox";
import { ROLE_DEFINITIONS } from "@/config/users";
import { useWorkspace } from "@/components/layout/WorkspaceContext";
import type { UserAccountStatus, UserRole, WorkspaceUser } from "@/types";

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
const MAILBOX_CHOICES = INBOX_MAILBOX_FILTERS.filter(
  (m) => m !== "All mailboxes"
);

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
  Active: "border-[#bcff01]/30 bg-[#18291d] text-[#c1ed38]",
  Invited: "border-[#38bdf8]/30 bg-[#10202b] text-[#7dd3fc]",
  Suspended: "border-rose-400/35 bg-[#2a131a] text-[#fda4af]",
};

export function UsersPageView() {
  const router = useRouter();
  const { activeUser, switchActiveUser, refreshWorkspaceUsers, navigateTo } =
    useWorkspace();

  const [users, setUsers] = useState<WorkspaceUser[]>([]);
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
  const [toast, setToast] = useState<string | null>(null);

  // Add User Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("SDR");
  const [newStatus, setNewStatus] = useState<UserAccountStatus>("Active");
  const [newMailboxes, setNewMailboxes] = useState<string[]>([
    "sales@devsohail.tech",
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/users", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            users?: WorkspaceUser[];
            summary?: UserSummary;
            taskCountsByUser?: Record<string, { open: number; done: number }>;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.users)) setUsers(data.users);
          if (data.summary) setSummary(data.summary);
          if (data.taskCountsByUser) setTaskCountsByUser(data.taskCountsByUser);
        }
      )
      .catch(() => {
        // Ignore network errors
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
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
        const hay = `${u.name} ${u.email} ${u.title} ${u.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, searchQuery]);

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
        showToast(data.error ?? "Unable to update user");
        return;
      }
      applyPayload(data);
      await refreshWorkspaceUsers();
      showToast("User updated");
    } catch {
      showToast("Failed to update user");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to remove user");
        return;
      }
      applyPayload(data);
      await refreshWorkspaceUsers();
      showToast("User removed");
    } catch {
      showToast("Failed to remove user");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim() || !newEmail.trim()) {
      setFormError("Name and email are required.");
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
          status: newStatus,
          assignedMailboxes: newMailboxes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Unable to create user");
        return;
      }
      applyPayload(data);
      await refreshWorkspaceUsers();
      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewTitle("");
      setNewRole("SDR");
      setNewStatus("Active");
      setNewMailboxes(["sales@devsohail.tech"]);
      showToast("Team member added");
    } catch {
      setFormError("Network error while adding user.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMailbox = (mb: string) => {
    setNewMailboxes((prev) =>
      prev.includes(mb) ? prev.filter((x) => x !== mb) : [...prev, mb]
    );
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
      detail: "Full workspace & settings control",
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
      detail: "Inbox, Meetings & Lead follow-up",
      icon: Headphones,
      accent: "text-[#fbbf24]",
      iconBg: "bg-[#2a2112] text-[#fbbf24]",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 pb-10 sm:px-6">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Users &amp; Role Management
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${ROLE_DEFINITIONS[activeUser.role].badgeClasses}`}
            >
              Acting as {activeUser.name} ({activeUser.role})
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#8b9892]">
            Configure Admin, Manager, and SDR permissions, assign outreach
            mailboxes, and manage task delegation across your team.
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
            onClick={() => navigateTo("tasks")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-2 text-xs font-medium text-[#eef2f0] transition-colors hover:border-[#bcff01]/45 hover:text-[#bcff01]"
          >
            <ClipboardList className="h-3.5 w-3.5 text-[#bcff01]" />
            <span>Task Management ({summary.openTasks})</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] shadow-[0_0_16px_rgba(188,255,1,0.22)] transition-colors hover:bg-[#bcff01]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
            Add User
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const active = roleFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                setRoleFilter((prev) =>
                  prev === card.id ? "All" : card.id
                )
              }
              aria-pressed={active}
              className={`flex items-start justify-between rounded-xl border bg-[#111717]/92 p-4 text-left transition-all hover:bg-[#151d1c] ${
                active ? "border-[#bcff01]/40" : "border-white/[0.06]"
              }`}
            >
              <div>
                <span className="text-xs font-medium text-[#96a49e]">
                  {card.label}
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold tracking-tight">
                  <span className={card.accent}>
                    {loading ? "—" : card.value}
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

      {/* 3-Role Access Matrix */}
      <section
        aria-label="Role permissions matrix"
        className="mt-4 rounded-xl border border-white/[0.06] bg-[#111717]/90 p-4"
      >
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              3-Role Permission Architecture
            </h2>
            <p className="text-[11px] text-[#7c8c86]">
              SDR handles Inbox, Meetings &amp; Lead follow-up; Manager runs
              Task Assignment &amp; Analytics; Admin controls the whole workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ROLE_OPTIONS.map((r) => (
              <span
                key={r}
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${ROLE_DEFINITIONS[r].badgeClasses}`}
              >
                {r}
              </span>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#7c8c86]">
                <th className="py-2 pr-4 font-medium">Workspace Module / Action</th>
                <th className="px-4 py-2 text-center font-semibold text-[#bcff01]">
                  Admin
                </th>
                <th className="px-4 py-2 text-center font-semibold text-[#7dd3fc]">
                  Manager
                </th>
                <th className="px-4 py-2 text-center font-semibold text-[#fbbf24]">
                  SDR
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.key} className="hover:bg-white/[0.02]">
                  <td className="py-2 pr-4 text-[#cdd7d3]">{row.label}</td>
                  {ROLE_OPTIONS.map((role) => {
                    const allowed = ROLE_DEFINITIONS[role].capabilities[row.key];
                    return (
                      <td key={role} className="px-4 py-2 text-center">
                        {allowed ? (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1a2e1f] text-[#bcff01]">
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </span>
                        ) : (
                          <span className="font-mono text-[#5b6963]">—</span>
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

      {/* Filter & Search Toolbar */}
      <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-white/[0.06] bg-[#111717]/85 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...ROLE_OPTIONS] as const).map((r) => {
            const active = roleFilter === r;
            const count =
              r === "All"
                ? users.length
                : users.filter((u) => u.role === r).length;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#2a4c3c]/75 text-[#bcff01] ring-1 ring-[#bcff01]/35"
                    : "bg-[#171f1e] text-[#96a49e] hover:bg-[#1d2725] hover:text-white"
                }`}
              >
                <span>{r}</span>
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
            id="users-search"
            name="usersSearch"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, role..."
            aria-label="Search users"
            className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#6e7d77] focus:border-[#bcff01]/45 focus:outline-none"
          />
        </div>
      </div>

      {/* Team Directory List */}
      <div className="mt-3.5 flex flex-col gap-2.5">
        {loading ? (
          <div className="rounded-xl border border-white/[0.06] bg-[#111717]/90 p-8 text-center text-xs text-[#7c8c86]">
            Loading team directory...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-xl border border-white/[0.06] bg-[#111717]/90 p-8 text-center text-xs text-[#7c8c86]">
            No team members match this filter.
          </div>
        ) : (
          filteredUsers.map((u) => {
            const counts = taskCountsByUser[u.id] ?? { open: 0, done: 0 };
            const isCurrentActive = u.id === activeUser.id;
            return (
              <article
                key={u.id}
                className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 transition-colors hover:border-[#9bd9b2]/20 lg:flex-row lg:items-center lg:justify-between"
              >
                {/* Left Identity & Mailboxes */}
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${u.avatarTone}`}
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
                      {isCurrentActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#bcff01]/15 px-2 py-0.5 font-mono text-[10px] text-[#bcff01]">
                          <UserCheck className="h-3 w-3" />
                          Active Session
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#96a49e]">
                      <span>{u.title}</span>
                      <span className="text-[#4a5752]">·</span>
                      <a
                        href={`mailto:${u.email}`}
                        className="font-mono text-[11px] text-[#7dd3fc] hover:text-[#bcff01] hover:underline"
                      >
                        {u.email}
                      </a>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.07] bg-[#0b100f] px-2 py-0.5 font-mono text-[#cdd7d3]">
                        <CheckSquare className="h-3 w-3 text-[#bcff01]" />
                        {counts.open} open · {counts.done} done
                      </span>
                      {u.assignedMailboxes.map((mb) => (
                        <span
                          key={mb}
                          className="inline-flex items-center gap-1 rounded-md border border-white/[0.06] bg-[#161e1d] px-2 py-0.5 font-mono text-[#9bd9b2]"
                        >
                          <Mail className="h-2.5 w-2.5 text-[#4d9472]" />
                          {mb}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Controls */}
                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0b100f] px-2.5 py-1.5 text-[11px] font-medium text-[#eef2f0] hover:border-[#bcff01]/40"
                    >
                      <span>Role: {u.role}</span>
                      <ChevronDown className="h-3 w-3 text-[#8b9892]" />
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
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                              u.role === r
                                ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                                : "text-[#cdd7d3] hover:bg-[#17201e]"
                            }`}
                          >
                            <span>{r}</span>
                            {u.role === r && <Check className="h-3 w-3" />}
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0b100f] px-2.5 py-1.5 text-[11px] font-medium text-[#cdd7d3] hover:border-[#9bd9b2]/35"
                    >
                      <span>{u.status}</span>
                      <ChevronDown className="h-3 w-3 text-[#8b9892]" />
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
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                              u.status === st
                                ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                                : "text-[#cdd7d3] hover:bg-[#17201e]"
                            }`}
                          >
                            <span>{st}</span>
                            {u.status === st && <Check className="h-3 w-3" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Assign Task */}
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/tasks?assigneeId=${encodeURIComponent(u.id)}&new=1`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#bcff01]/35 bg-[#1a2e1f] px-2.5 py-1.5 text-[11px] font-medium text-[#bcff01] transition-colors hover:bg-[#bcff01] hover:text-[#050908]"
                  >
                    <CheckSquare className="h-3 w-3" />
                    <span>Assign Task</span>
                  </button>

                  {/* Act as User (Role Preview) */}
                  {!isCurrentActive && u.status === "Active" && (
                    <button
                      type="button"
                      onClick={() => switchActiveUser(u.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#171f1e] px-2.5 py-1.5 text-[11px] font-medium text-[#7dd3fc] hover:border-[#38bdf8]/40 hover:text-white"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Preview Role</span>
                    </button>
                  )}

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(u.id)}
                    aria-label={`Remove ${u.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-[#171f1e] text-[#8b9892] transition-colors hover:border-rose-400/40 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add User Modal */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add team user"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Add Workspace Member
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <label
                  htmlFor="new-user-name"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Full Name
                </label>
                <input
                  id="new-user-name"
                  name="userName"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Omar Farooq"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-user-email"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Work Email
                </label>
                <input
                  id="new-user-email"
                  name="userEmail"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="omar@devsohail.tech"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-user-title"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Job Title
                </label>
                <input
                  id="new-user-title"
                  name="userTitle"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Outbound SDR · SaaS"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Role
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setNewRole(r)}
                      className={`rounded-xl border px-3 py-2 font-semibold transition-colors ${
                        newRole === r
                          ? "border-[#bcff01]/50 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.08] bg-[#0b100f] text-[#96a49e] hover:text-white"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10.5px] text-[#75847e]">
                  {ROLE_DEFINITIONS[newRole].tagline}
                </p>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Assigned Mailboxes
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {MAILBOX_CHOICES.map((mb) => {
                    const checked = newMailboxes.includes(mb);
                    return (
                      <button
                        key={mb}
                        type="button"
                        onClick={() => toggleMailbox(mb)}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] ${
                          checked
                            ? "border-[#bcff01]/40 bg-[#18291d] text-[#c1ed38]"
                            : "border-white/[0.07] bg-[#0b100f] text-[#8b9892]"
                        }`}
                      >
                        <span className="truncate">{mb}</span>
                        {checked && <Check className="h-3 w-3 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p className="rounded-lg border border-rose-400/35 bg-[#2a131a] px-3 py-1.5 text-[11px] text-rose-300">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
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
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-60"
              >
                {submitting ? "Adding..." : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
