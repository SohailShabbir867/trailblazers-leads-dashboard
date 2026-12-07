"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckSquare,
  Plus,
  Search,
  Calendar,
  Trash2,
  X,
  Check,
  ChevronDown,
  Rocket,
  Clock,
  CheckCircle2,
  UserCog,
  Pencil,
  Users,
  LayoutList,
} from "lucide-react";
import { ROLE_DEFINITIONS } from "@/config/users";
import { useWorkspace } from "@/components/layout/WorkspaceContext";
import type {
  TeamTaskCategory,
  TeamTaskListItem,
  TeamTaskPriority,
  TeamTaskStatus,
  WorkspaceUser,
} from "@/types";

interface TaskSummary {
  total: number;
  todo: number;
  onboarding: number;
  inProgress: number;
  complete: number;
  highPriority: number;
}

const STATUS_META: Record<
  TeamTaskStatus,
  { label: string; classes: string; dot: string }
> = {
  todo: {
    label: "To Do",
    dot: "#94a3b8",
    classes: "border-white/[0.1] bg-[#171f1e] text-[#cbd5e1]",
  },
  onboarding: {
    label: "Onboarding",
    dot: "#fbbf24",
    classes: "border-amber-400/35 bg-[#2a2112] text-[#fbbf24]",
  },
  in_progress: {
    label: "In Progress",
    dot: "#38bdf8",
    classes: "border-[#38bdf8]/35 bg-[#10202b] text-[#7dd3fc]",
  },
  complete: {
    label: "Complete",
    dot: "#bcff01",
    classes: "border-[#bcff01]/35 bg-[#18291d] text-[#c1ed38]",
  },
};

const PRIORITY_BADGE: Record<TeamTaskPriority, string> = {
  urgent: "border-rose-400/40 bg-[#2a131a] text-rose-300",
  high: "border-amber-400/40 bg-[#2a2112] text-[#fbbf24]",
  medium: "border-[#38bdf8]/30 bg-[#10202b] text-[#7dd3fc]",
  low: "border-white/[0.08] bg-[#161e1d] text-[#96a49e]",
};

const CATEGORY_OPTIONS: TeamTaskCategory[] = [
  "Onboarding",
  "Operations",
  "Outreach Prep",
  "Research",
  "General",
];

const PRIORITY_OPTIONS: TeamTaskPriority[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

const STATUS_OPTIONS: TeamTaskStatus[] = [
  "todo",
  "onboarding",
  "in_progress",
  "complete",
];

export function TasksPageView() {
  const searchParams = useSearchParams();
  const initialAssigneeParam = searchParams.get("assigneeId");
  const openNewParam = searchParams.get("new");

  const { activeUser, navigateTo } = useWorkspace();
  const isAdmin = activeUser.role === "Admin";

  const [tasks, setTasks] = useState<TeamTaskListItem[]>([]);
  const [users, setUsers] = useState<WorkspaceUser[]>([]);
  const [summary, setSummary] = useState<TaskSummary>({
    total: 0,
    todo: 0,
    onboarding: 0,
    inProgress: 0,
    complete: 0,
    highPriority: 0,
  });
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<"byUser" | "list">("byUser");
  const [statusFilter, setStatusFilter] = useState<"all" | TeamTaskStatus>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>(
    () => initialAssigneeParam ?? "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [openStatusTaskId, setOpenStatusTaskId] = useState<string | null>(null);
  const [openAssigneeTaskId, setOpenAssigneeTaskId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  // Create / Edit Task Modal
  const [modalOpen, setModalOpen] = useState(
    () => openNewParam === "1" && isAdmin
  );
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAssigneeId, setFormAssigneeId] = useState(
    () => initialAssigneeParam ?? ""
  );
  const [formPriority, setFormPriority] = useState<TeamTaskPriority>("high");
  const [formCategory, setFormCategory] =
    useState<TeamTaskCategory>("Onboarding");
  const [formStatus, setFormStatus] = useState<TeamTaskStatus>("todo");
  const [formDueDate, setFormDueDate] = useState("2026-12-03");
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const applyPayload = (data: {
    tasks?: TeamTaskListItem[];
    users?: WorkspaceUser[];
    summary?: TaskSummary;
  }) => {
    if (Array.isArray(data.tasks)) setTasks(data.tasks);
    if (Array.isArray(data.users)) {
      setUsers(data.users);
      setFormAssigneeId((prev) => {
        if (prev && data.users!.some((u) => u.id === prev)) return prev;
        const firstSdr = data.users!.find((u) => u.role === "SDR");
        return firstSdr?.id ?? data.users![0]?.id ?? "";
      });
    }
    if (data.summary) setSummary(data.summary);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tasks", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            tasks?: TeamTaskListItem[];
            users?: WorkspaceUser[];
            summary?: TaskSummary;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.tasks)) setTasks(data.tasks);
          if (Array.isArray(data.users)) {
            setUsers(data.users);
            setFormAssigneeId((prev) => {
              if (prev && data.users!.some((u) => u.id === prev)) return prev;
              const firstSdr = data.users!.find((u) => u.role === "SDR");
              return firstSdr?.id ?? data.users![0]?.id ?? "";
            });
          }
          if (data.summary) setSummary(data.summary);
        }
      )
      .catch(() => {
        // Keep fallback
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (assigneeFilter !== "all" && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${t.title} ${t.description} ${t.assigneeName} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, assigneeFilter, searchQuery]);

  const usersForGroupedView = useMemo(() => {
    const scoped =
      assigneeFilter === "all"
        ? users
        : users.filter((u) => u.id === assigneeFilter);
    return scoped.map((u) => ({
      user: u,
      tasks: filteredTasks.filter((t) => t.assigneeId === u.id),
    }));
  }, [users, assigneeFilter, filteredTasks]);

  const openCreateModal = (preselectUserId?: string) => {
    setEditingTaskId(null);
    setFormTitle("");
    setFormDesc("");
    setFormPriority("high");
    setFormCategory("Onboarding");
    setFormStatus("todo");
    setFormDueDate("2026-12-03");
    if (preselectUserId) {
      setFormAssigneeId(preselectUserId);
    } else {
      const firstSdr = users.find((u) => u.role === "SDR");
      setFormAssigneeId(firstSdr?.id ?? users[0]?.id ?? "");
    }
    setModalOpen(true);
  };

  const openEditModal = (task: TeamTaskListItem) => {
    setEditingTaskId(task.id);
    setFormTitle(task.title);
    setFormDesc(task.description);
    setFormAssigneeId(task.assigneeId);
    setFormPriority(task.priority);
    setFormCategory(task.category);
    setFormStatus(task.status);
    setFormDueDate(task.dueDate);
    setModalOpen(true);
  };

  const handlePatchTask = async (
    taskId: string,
    patch: { status?: TeamTaskStatus; assigneeId?: string }
  ) => {
    setOpenStatusTaskId(null);
    setOpenAssigneeTaskId(null);
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        applyPayload(data);
        if (patch.assigneeId) {
          showToast("Task reassigned");
        } else if (patch.status) {
          showToast(`Marked as ${STATUS_META[patch.status].label}`);
        }
      }
    } catch {
      showToast("Update failed");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        applyPayload(data);
        showToast("Task deleted");
      }
    } catch {
      showToast("Delete failed");
    }
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formAssigneeId) return;
    setSubmitting(true);
    try {
      const url = editingTaskId
        ? `/api/tasks/${encodeURIComponent(editingTaskId)}`
        : "/api/tasks";
      const method = editingTaskId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle.trim(),
          description: formDesc.trim(),
          assigneeId: formAssigneeId,
          priority: formPriority,
          category: formCategory,
          status: formStatus,
          dueDate: formDueDate,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        applyPayload(data);
        setModalOpen(false);
        setEditingTaskId(null);
        showToast(editingTaskId ? "Task updated" : "Task created & assigned");
      }
    } catch {
      showToast("Failed to save task");
    } finally {
      setSubmitting(false);
    }
  };

  const kpiCards = [
    {
      id: "all" as const,
      label: "Total Tasks",
      value: summary.total,
      detail: "Across all workspace users",
      icon: CheckSquare,
      accent: "text-white",
      iconBg: "bg-[#1a2221] text-[#9bd9b2]",
    },
    {
      id: "onboarding" as const,
      label: "Onboarding",
      value: summary.onboarding,
      detail: "Active onboarding checklists",
      icon: Rocket,
      accent: "text-[#fbbf24]",
      iconBg: "bg-[#2a2112] text-[#fbbf24]",
    },
    {
      id: "in_progress" as const,
      label: "To Do & In Progress",
      value: summary.todo + summary.inProgress,
      detail: `${summary.todo} to do · ${summary.inProgress} in progress`,
      icon: Clock,
      accent: "text-[#38bdf8]",
      iconBg: "bg-[#11222e] text-[#38bdf8]",
    },
    {
      id: "complete" as const,
      label: "Complete",
      value: summary.complete,
      detail: "Marked complete by team",
      icon: CheckCircle2,
      accent: "text-[#bcff01]",
      iconBg: "bg-[#1a2e1f] text-[#bcff01]",
    },
  ];

  const renderTaskCard = (task: TeamTaskListItem) => {
    const st = STATUS_META[task.status];
    const isOnboarding = task.status === "onboarding";
    const isComplete = task.status === "complete";
    return (
      <article
        key={task.id}
        className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 transition-colors hover:border-[#9bd9b2]/20 lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Left: Task Title, Description & Meta */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handlePatchTask(task.id, {
                  status: isComplete ? "todo" : "complete",
                })
              }
              aria-label={
                isComplete
                  ? `Reopen ${task.title}`
                  : `Mark ${task.title} complete`
              }
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                isComplete
                  ? "border-[#bcff01] bg-[#bcff01] text-[#050908]"
                  : "border-white/[0.2] bg-[#0b100f] text-transparent hover:border-[#bcff01]/60"
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
            </button>

            <h3
              className={`text-sm font-semibold ${
                isComplete ? "text-[#7c8c86] line-through" : "text-white"
              }`}
            >
              {task.title}
            </h3>

            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${st.classes}`}
            >
              {st.label}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${PRIORITY_BADGE[task.priority]}`}
            >
              {task.priority}
            </span>
            <span className="rounded-md border border-white/[0.07] bg-[#161e1d] px-2 py-0.5 text-[10.5px] text-[#9bd9b2]">
              {task.category}
            </span>
          </div>

          {task.description && (
            <p className="mt-1.5 pl-7 text-xs leading-relaxed text-[#a7b4ae]">
              {task.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2.5 pl-7 text-[11px] text-[#7c8c86]">
            <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.06] bg-[#0b100f] px-2 py-0.5 font-mono text-[#cdd7d3]">
              <Calendar className="h-3 w-3 text-[#bcff01]" />
              Due {task.dueDate}
            </span>
            <span>Assigned by {task.assignedByName}</span>
            <span>·</span>
            <span className="text-[#cdd7d3]">
              Assignee: {task.assigneeName} ({task.assigneeRole})
            </span>
          </div>
        </div>

        {/* Right Controls: Onboarding / Complete / Status / Assignee / Admin Edit & Delete */}
        <div className="flex flex-wrap items-center gap-1.5 pl-7 lg:shrink-0 lg:pl-0">
          {/* Mark Onboarding */}
          <button
            type="button"
            onClick={() => handlePatchTask(task.id, { status: "onboarding" })}
            aria-pressed={isOnboarding}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              isOnboarding
                ? "border-amber-400/50 bg-[#2a2112] text-[#fbbf24]"
                : "border-white/[0.08] bg-[#171f1e] text-[#cdd7d3] hover:border-amber-400/40 hover:text-[#fbbf24]"
            }`}
          >
            <Rocket className="h-3 w-3" />
            <span>Onboarding</span>
          </button>

          {/* Mark Complete */}
          <button
            type="button"
            onClick={() => handlePatchTask(task.id, { status: "complete" })}
            aria-pressed={isComplete}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              isComplete
                ? "border-[#bcff01]/50 bg-[#1a2e1f] text-[#bcff01]"
                : "border-white/[0.08] bg-[#171f1e] text-[#cdd7d3] hover:border-[#bcff01]/45 hover:text-[#bcff01]"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" />
            <span>Complete</span>
          </button>

          {/* Full Status Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenStatusTaskId((p) => (p === task.id ? null : task.id));
                setOpenAssigneeTaskId(null);
              }}
              aria-label={`Change status for ${task.title}`}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 font-mono text-[10.5px] ${st.classes}`}
            >
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>
            {openStatusTaskId === task.id && (
              <div className="absolute right-0 z-30 mt-1 w-36 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePatchTask(task.id, { status: opt })}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      task.status === opt
                        ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                        : "text-[#cdd7d3] hover:bg-[#17201e]"
                    }`}
                  >
                    <span>{STATUS_META[opt].label}</span>
                    {task.status === opt && <Check className="h-3 w-3" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Admin Reassign User Dropdown */}
          {isAdmin && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenAssigneeTaskId((p) =>
                    p === task.id ? null : task.id
                  );
                  setOpenStatusTaskId(null);
                }}
                aria-label={`Reassign ${task.title}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1.5 text-[11px] text-[#eef2f0] hover:border-[#bcff01]/40"
              >
                <span
                  className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border text-[9px] font-bold ${task.assigneeTone}`}
                >
                  {task.assigneeInitials}
                </span>
                <span>{task.assigneeName}</span>
                <ChevronDown className="h-3 w-3 text-[#8b9892]" />
              </button>

              {openAssigneeTaskId === task.id && (
                <div className="absolute right-0 z-30 mt-1 max-h-48 w-52 overflow-y-auto rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() =>
                        handlePatchTask(task.id, { assigneeId: u.id })
                      }
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                        task.assigneeId === u.id
                          ? "bg-[#2a4c3c]/70 font-semibold text-[#bcff01]"
                          : "text-[#cdd7d3] hover:bg-[#17201e]"
                      }`}
                    >
                      <span className="truncate">
                        {u.name} ({u.role})
                      </span>
                      {task.assigneeId === u.id && (
                        <Check className="h-3 w-3 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Admin Edit & Delete */}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openEditModal(task)}
                aria-label={`Edit task ${task.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-[#171f1e] text-[#9bd9b2] transition-colors hover:border-[#bcff01]/40 hover:text-[#bcff01]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTask(task.id)}
                aria-label={`Delete task ${task.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-[#171f1e] text-[#8b9892] transition-colors hover:border-rose-400/40 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1560px] pl-16 pr-4 pb-10 sm:pl-20 sm:pr-7">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Task Management
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${ROLE_DEFINITIONS[activeUser.role].badgeClasses}`}
            >
              {activeUser.name} · {activeUser.role}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#8b9892]">
            {isAdmin
              ? "Manage team tasks, write instructions, assign work to SDRs or team members, and monitor onboarding & completion."
              : "View all team users and their assigned tasks, and mark tasks as Onboarding or Complete."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toast && (
            <span className="rounded-lg border border-[#bcff01]/35 bg-[#192b1e] px-2.5 py-1 font-mono text-[11px] text-[#bcff01]">
              {toast}
            </span>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigateTo("users")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#111717] px-3 py-2 text-xs font-medium text-[#eef2f0] hover:border-[#bcff01]/45 hover:text-[#bcff01]"
            >
              <UserCog className="h-3.5 w-3.5 text-[#bcff01]" />
              <span>Users &amp; Roles</span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d6feb8] px-3.5 py-2 text-xs font-semibold text-[#050908] shadow-[0_0_16px_rgba(188,255,1,0.22)] transition-colors hover:bg-[#bcff01]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
              Create &amp; Assign Task
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === card.id ? "all" : card.id
                )
              }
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

      {/* All Team Users Overview Strip */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setAssigneeFilter("all")}
          className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
            assigneeFilter === "all"
              ? "border-[#bcff01]/45 bg-[#1a2e1f]/75 text-[#bcff01]"
              : "border-white/[0.06] bg-[#111717]/90 text-[#96a49e] hover:text-white"
          }`}
        >
          <p className="font-semibold">All Users ({users.length})</p>
          <p className="mt-0.5 font-mono text-[10px] opacity-80">
            {tasks.filter((t) => t.status !== "complete").length} open ·{" "}
            {summary.complete} complete
          </p>
        </button>

        {users.map((u) => {
          const userTasks = tasks.filter((t) => t.assigneeId === u.id);
          const onboardingCount = userTasks.filter(
            (t) => t.status === "onboarding"
          ).length;
          const completeCount = userTasks.filter(
            (t) => t.status === "complete"
          ).length;
          const active = assigneeFilter === u.id;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() =>
                setAssigneeFilter((prev) => (prev === u.id ? "all" : u.id))
              }
              className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                active
                  ? "border-[#bcff01]/45 bg-[#1a2e1f]/75 text-white"
                  : "border-white/[0.06] bg-[#111717]/90 text-[#cdd7d3] hover:border-[#9bd9b2]/25"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold ${u.avatarTone}`}
              >
                {u.initials}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-medium">{u.name}</span>
                  <span
                    className={`rounded border px-1 py-0.2 font-mono text-[9px] ${ROLE_DEFINITIONS[u.role].badgeClasses}`}
                  >
                    {u.role}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-[#7c8c86]">
                  {userTasks.length} assigned · {onboardingCount} onboarding ·{" "}
                  {completeCount} complete
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters & View Mode Toolbar */}
      <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-white/[0.06] bg-[#111717]/85 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", ...STATUS_OPTIONS] as const).map((st) => {
            const active = statusFilter === st;
            const label = st === "all" ? "All" : STATUS_META[st].label;
            const count =
              st === "all"
                ? tasks.length
                : tasks.filter((t) => t.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#2a4c3c]/75 text-[#bcff01] ring-1 ring-[#bcff01]/35"
                    : "bg-[#171f1e] text-[#96a49e] hover:bg-[#1d2725] hover:text-white"
                }`}
              >
                <span>{label}</span>
                <span className="rounded bg-[#0e1413] px-1.5 py-0.5 font-mono text-[10px] text-[#8b9892]">
                  {count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setAssigneeFilter((prev) =>
                prev === activeUser.id ? "all" : activeUser.id
              )
            }
            className={`ml-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              assigneeFilter === activeUser.id
                ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                : "border-white/[0.08] bg-[#0b100f] text-[#9bd9b2] hover:text-white"
            }`}
          >
            My Assigned Tasks
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Group by User vs Flat List */}
          <div className="flex rounded-xl border border-white/[0.08] bg-[#0b100f] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("byUser")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                viewMode === "byUser"
                  ? "bg-[#2a4c3c] text-[#bcff01]"
                  : "text-[#8b9892] hover:text-white"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>All Users View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-[#2a4c3c] text-[#bcff01]"
                  : "text-[#8b9892] hover:text-white"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>Flat List</span>
            </button>
          </div>

          <div className="relative flex-1 sm:w-60 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7d77]" />
            <input
              id="tasks-search"
              name="tasksSearch"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search task title, description, user..."
              aria-label="Search tasks"
              className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] py-1.5 pl-8 pr-3 text-xs text-[#eef2f0] placeholder:text-[#6e7d77] focus:border-[#bcff01]/45 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Main Content: Grouped By User OR Flat List */}
      {loading ? (
        <div className="mt-3.5 rounded-xl border border-white/[0.06] bg-[#111717]/90 p-8 text-center text-xs text-[#7c8c86]">
          Loading team tasks...
        </div>
      ) : viewMode === "byUser" ? (
        <div className="mt-3.5 flex flex-col gap-4">
          {usersForGroupedView.map(({ user, tasks: userTasks }) => (
            <section
              key={user.id}
              aria-label={`Tasks assigned to ${user.name}`}
              className="rounded-2xl border border-white/[0.07] bg-[#0e1413]/90 p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${user.avatarTone}`}
                  >
                    {user.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-white">
                        {user.name}
                      </h2>
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${ROLE_DEFINITIONS[user.role].badgeClasses}`}
                      >
                        {user.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7c8c86]">{user.title}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-white/[0.07] bg-[#161e1d] px-2.5 py-1 font-mono text-[10.5px] text-[#cdd7d3]">
                    {userTasks.length} shown ·{" "}
                    {userTasks.filter((t) => t.status === "onboarding").length}{" "}
                    onboarding ·{" "}
                    {userTasks.filter((t) => t.status === "complete").length}{" "}
                    complete
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openCreateModal(user.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#bcff01]/35 bg-[#1a2e1f] px-2.5 py-1 text-[11px] font-medium text-[#bcff01] hover:bg-[#bcff01] hover:text-[#050908]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Assign to {user.name.split(" ")[0]}</span>
                    </button>
                  )}
                </div>
              </div>

              {userTasks.length === 0 ? (
                <p className="py-2 text-xs text-[#6e7d77]">
                  No tasks matching this filter assigned to {user.name}.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {userTasks.map(renderTaskCard)}
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-3.5 flex flex-col gap-2.5">
          {filteredTasks.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-[#111717]/90 p-8 text-center text-xs text-[#7c8c86]">
              No tasks match the current filter.
            </div>
          ) : (
            filteredTasks.map(renderTaskCard)
          )}
        </div>
      )}

      {/* Admin Create / Edit Task Modal */}
      {modalOpen && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingTaskId ? "Edit task" : "Create and assign task"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveTask}
            className="w-full max-w-md rounded-2xl border border-[#9bd9b2]/20 bg-[#111717] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                {editingTaskId ? "Edit Task" : "Create & Assign Team Task"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <label
                  htmlFor="task-title-input"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Task Title
                </label>
                <input
                  id="task-title-input"
                  name="taskTitle"
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Complete SDR onboarding setup"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="task-desc-input"
                  className="mb-1 block text-[11px] text-[#8b9892]"
                >
                  Task Description &amp; Instructions
                </label>
                <textarea
                  id="task-desc-input"
                  name="taskDescription"
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Write clear instructions for the assigned SDR or team member..."
                  className="w-full resize-none rounded-xl border border-white/[0.08] bg-[#0b100f] px-3 py-2 text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Assign To User (SDR / Manager / Admin)
                </span>
                <div className="grid max-h-32 grid-cols-1 gap-1.5 overflow-y-auto">
                  {users.map((u) => {
                    const selected = formAssigneeId === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setFormAssigneeId(u.id)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-left ${
                          selected
                            ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                            : "border-white/[0.07] bg-[#0b100f] text-[#cdd7d3] hover:text-white"
                        }`}
                      >
                        <span className="truncate font-medium">{u.name}</span>
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${ROLE_DEFINITIONS[u.role].badgeClasses}`}
                        >
                          {u.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Initial Status
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFormStatus(opt)}
                      className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-medium ${
                        formStatus === opt
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                      }`}
                    >
                      {STATUS_META[opt].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                    Priority
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {PRIORITY_OPTIONS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setFormPriority(p)}
                        className={`rounded-lg border px-2 py-1 font-mono text-[10.5px] uppercase ${
                          formPriority === p
                            ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                            : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="task-due-date"
                    className="mb-1.5 block text-[11px] text-[#8b9892]"
                  >
                    Due Date
                  </label>
                  <input
                    id="task-due-date"
                    name="taskDueDate"
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0b100f] px-2.5 py-1.5 font-mono text-xs text-[#eef2f0] focus:border-[#bcff01]/45 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-[#8b9892]">
                  Category
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_OPTIONS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormCategory(cat)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                        formCategory === cat
                          ? "border-[#bcff01]/45 bg-[#1a2e1f] text-[#bcff01]"
                          : "border-white/[0.07] bg-[#0b100f] text-[#96a49e]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-[#8b9892] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#d6feb8] px-4 py-2 text-xs font-semibold text-[#050908] hover:bg-[#bcff01] disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : editingTaskId
                    ? "Save Changes"
                    : "Create & Assign"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
