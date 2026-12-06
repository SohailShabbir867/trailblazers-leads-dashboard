import type { InboxTag, InboxThread } from "@/types";

export const INBOX_MAILBOX_FILTERS = [
  "All mailboxes",
  "contact@devsohail.tech",
  "support@roombridge.site",
  "admin@roombridge.site",
] as const;

export type MailboxFilter = string;

export const DEFAULT_CAMPAIGN_TYPES = [
  "RoomBridge Hostels",
  "Software Services",
] as const;

export const DEFAULT_LEAD_CATEGORIES = [
  "Website Development",
  "App Development",
  "AI & Automation",
  "Software & Integrations",
  "Dashboards & CRM",
  "Graphic Design",
  "E-commerce Development",
  "Website & Software",
  "Hostel Onboarding",
] as const;

export const DEFAULT_DOMAIN_CAMPAIGN_RULES: Record<string, string[]> = {
  "roombridge.site": ["RoomBridge Hostels"],
  "devsohail.tech": ["Software Services"],
};

export const INBOX_TAG_FILTERS: {
  id: "All" | InboxTag;
  label: string;
  dotColor?: string;
}[] = [
  { id: "All", label: "All" },
  { id: "Positive", label: "Positive", dotColor: "#46ec56" },
  { id: "Negative", label: "Negative", dotColor: "#fb7185" },
  { id: "Neutral", label: "Neutral", dotColor: "#94a3b8" },
  { id: "Unsubscribe", label: "Unsubscribe", dotColor: "#f59e0b" },
  { id: "Follow-up", label: "Follow-up", dotColor: "#38bdf8" },
];

export const AVAILABLE_MANUAL_TAGS = [
  "Interested",
  "Hostel owner",
  "Software client",
  "Meeting request",
  "Follow-up",
  "Not interested",
];

// Clean production workspace — leads are imported via /leads or received via Mailflare webhooks
export const INITIAL_INBOX_THREADS: InboxThread[] = [];
