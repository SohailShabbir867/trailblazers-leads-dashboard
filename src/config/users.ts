import type {
  NavSectionId,
  TeamTask,
  UserRole,
  WorkspaceUser,
} from "@/types";

export interface RoleDefinition {
  role: UserRole;
  label: string;
  tagline: string;
  badgeClasses: string;
  allowedSections: NavSectionId[];
  capabilities: {
    inbox: boolean;
    meetings: boolean;
    leadsActivity: boolean;
    taskExecution: boolean;
    taskAssignment: boolean;
    campaignsAndMailboxes: boolean;
    analyticsAndReports: boolean;
    usersAndSettings: boolean;
  };
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  Admin: {
    role: "Admin",
    label: "Admin",
    tagline: "Full control across users, tasks, mailboxes, campaigns, and settings.",
    badgeClasses: "border-[#bcff01]/40 bg-[#1a2e1f] text-[#bcff01]",
    allowedSections: [
      "home",
      "dashboard",
      "inbox",
      "queue",
      "leads",
      "campaigns",
      "meetings",
      "tags",
      "mailboxes",
      "performance",
      "reports",
      "activity",
      "templates",
      "tasks",
      "users",
      "settings",
    ],
    capabilities: {
      inbox: true,
      meetings: true,
      leadsActivity: true,
      taskExecution: true,
      taskAssignment: true,
      campaignsAndMailboxes: true,
      analyticsAndReports: true,
      usersAndSettings: true,
    },
  },
  Manager: {
    role: "Manager",
    label: "Manager",
    tagline: "Assigns tasks, tracks SDR performance, and oversees leads & campaigns.",
    badgeClasses: "border-[#38bdf8]/40 bg-[#10202b] text-[#7dd3fc]",
    allowedSections: [
      "home",
      "dashboard",
      "inbox",
      "queue",
      "leads",
      "campaigns",
      "meetings",
      "tags",
      "performance",
      "reports",
      "activity",
      "templates",
      "tasks",
    ],
    capabilities: {
      inbox: true,
      meetings: true,
      leadsActivity: true,
      taskExecution: true,
      taskAssignment: true,
      campaignsAndMailboxes: true,
      analyticsAndReports: true,
      usersAndSettings: false,
    },
  },
  SDR: {
    role: "SDR",
    label: "SDR",
    tagline: "Manages Inbox conversations, Meetings calendar, and Lead follow-up activity.",
    badgeClasses: "border-amber-400/35 bg-[#2a2112] text-[#fbbf24]",
    allowedSections: [
      "home",
      "inbox",
      "queue",
      "leads",
      "meetings",
      "tags",
      "tasks",
    ],
    capabilities: {
      inbox: true,
      meetings: true,
      leadsActivity: true,
      taskExecution: true,
      taskAssignment: false,
      campaignsAndMailboxes: false,
      analyticsAndReports: false,
      usersAndSettings: false,
    },
  },
};

export function canRoleAccessSection(
  role: UserRole,
  section: NavSectionId
): boolean {
  return ROLE_DEFINITIONS[role].allowedSections.includes(section);
}

export const INITIAL_USERS: WorkspaceUser[] = [
  {
    id: "usr-1",
    name: "Sohail Shabbir",
    initials: "SS",
    avatarTone: "bg-[#1a3326] text-[#bcff01] border-[#bcff01]/40",
    email: "contact@devsohail.tech",
    role: "Admin",
    status: "Active",
    title: "Founder & Workspace Admin",
    assignedMailboxes: [
      "contact@devsohail.tech",
      "support@roombridge.site",
      "admin@roombridge.site",
    ],
    createdAt: "2026-12-06",
  },
];

export const INITIAL_TEAM_TASKS: TeamTask[] = [];
