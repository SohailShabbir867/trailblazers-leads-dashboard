import {
  Home,
  LayoutGrid,
  Mail,
  ListFilter,
  Users,
  Megaphone,
  Calendar,
  Tag,
  Server,
  TrendingUp,
  FileText,
  UserCog,
  CheckSquare,
} from "lucide-react";
import type { NavItem, NavSectionId } from "@/types";

export const REPORTING_SUBITEMS: NavItem[] = [
  {
    id: "performance",
    label: "Performance",
    description: "Channel conversion, reply rates, and outreach volume",
    phase: "Phase 4",
    icon: TrendingUp,
  },
  {
    id: "reports",
    label: "Reports",
    description: "Scheduled weekly summaries and deliverability reports",
    phase: "Phase 4",
    icon: FileText,
  },
  {
    id: "activity",
    label: "Activity Log",
    description: "Audit trail of sent emails, draft edits, and reassignments",
    phase: "Phase 4",
    icon: ListFilter,
  },
];

export const SIDEBAR_ITEMS: NavItem[] = [
  {
    id: "home",
    label: "Home",
    description: "Command overview and system health",
    phase: "Landing",
    icon: Home,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    description: "Sales activity, outreach performance, pipeline and meetings",
    phase: "Phase 4",
    icon: LayoutGrid,
  },
  {
    id: "inbox",
    label: "Inbox",
    description: "Unified threads & AI draft replies",
    phase: "Phase 2",
    icon: Mail,
  },
  {
    id: "queue",
    label: "Queue",
    description: "High-priority warm replies",
    phase: "Phase 3",
    icon: ListFilter,
  },
  {
    id: "leads",
    label: "Leads",
    description: "Import & manage RoomBridge Hostels and Software Services leads",
    phase: "Phase 1",
    icon: Users,
  },
  {
    id: "campaigns",
    label: "Campaigns",
    description: "Multi-step outreach sequences",
    phase: "Phase 2",
    icon: Megaphone,
  },
  {
    id: "meetings",
    label: "Meetings",
    description: "Cal.com bookings & calendar",
    phase: "Phase 4",
    icon: Calendar,
  },
  {
    id: "tags",
    label: "Tags",
    description: "Keyword & AI auto-tagging rules",
    phase: "Phase 3",
    icon: Tag,
  },
  {
    id: "mailboxes",
    label: "Mailboxes",
    description: "Mailflare custom emails, domain DNS & campaign routing",
    phase: "Phase 2",
    icon: Server,
  },
  {
    id: "templates",
    label: "Templates",
    description: "Reusable outreach copy & snippets",
    phase: "Phase 2",
    icon: FileText,
  },
  {
    id: "tasks",
    label: "Tasks",
    description: "Assign, prioritize, and track team follow-up tasks",
    phase: "Phase 4",
    icon: CheckSquare,
  },
  {
    id: "users",
    label: "Users",
    description: "Roles (Admin, Manager, SDR), permissions & team directory",
    phase: "Phase 1",
    icon: UserCog,
  },
];

export const PRIMARY_BEFORE_REPORTING = SIDEBAR_ITEMS.slice(0, 9);
export const PRIMARY_AFTER_REPORTING = SIDEBAR_ITEMS.slice(9);

export const SYSTEM_NODES = [
  { name: "Oracle VPS & Docker", status: "Online" },
  { name: "PostgreSQL (RLS)", status: "Healthy" },
  { name: "Cloudflare Tunnel & Worker", status: "Active" },
  { name: "n8n Automation Workers", status: "Running" },
];

export const SECTION_PATHS: Record<NavSectionId, string> = {
  home: "/",
  dashboard: "/dashboard",
  inbox: "/inbox",
  queue: "/queue",
  leads: "/leads",
  campaigns: "/campaigns",
  meetings: "/meetings",
  tags: "/tags",
  mailboxes: "/mailboxes",
  performance: "/performance",
  reports: "/reports",
  activity: "/activity",
  templates: "/templates",
  tasks: "/tasks",
  users: "/users",
  settings: "/settings",
};

export const DYNAMIC_SECTION_SLUGS: Exclude<
  NavSectionId,
  | "home"
  | "dashboard"
  | "inbox"
  | "leads"
  | "meetings"
  | "users"
  | "tasks"
  | "mailboxes"
>[] = [
  "queue",
  "campaigns",
  "tags",
  "performance",
  "reports",
  "activity",
  "templates",
  "settings",
];

export function getSectionFromPathname(pathname: string): NavSectionId {
  if (!pathname || pathname === "/") return "home";
  const segment = pathname.split("/").filter(Boolean)[0] as NavSectionId;
  return segment && segment in SECTION_PATHS ? segment : "home";
}
