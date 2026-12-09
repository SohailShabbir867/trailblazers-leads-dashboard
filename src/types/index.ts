import type React from "react";

export type NavSectionId =
  | "home"
  | "dashboard"
  | "inbox"
  | "queue"
  | "leads"
  | "campaigns"
  | "meetings"
  | "tags"
  | "mailboxes"
  | "performance"
  | "reports"
  | "activity"
  | "templates"
  | "users"
  | "tasks"
  | "settings";

export interface NavItem {
  id: NavSectionId;
  label: string;
  description: string;
  phase: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}

export type TimeframeKey = "7D" | "14D" | "30D";

export interface SentimentDataPoint {
  label: string;
  positive: number;
  neutral: number;
  negative: number;
}

export interface KpiMetric {
  label: string;
  value: string;
  delta: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export type UserAvailability = "Operational" | "Away";

export type InboxTag =
  | "Positive"
  | "Negative"
  | "Neutral"
  | "Unsubscribe"
  | "Follow-up";

export interface InboxAttachment {
  name: string;
  size: string;
}

export interface InboxMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  direction: "inbound" | "outbound";
  mailbox: string;
  time: string;
  body: string;
  attachment?: InboxAttachment;
  deliveryStatus?: "sent" | "local_only" | "failed";
  deliveryError?: string;
  trackingId?: string;
  trackOpens?: boolean;
  sentAtIso?: string;
  openCount?: number;
  firstOpenedAt?: string;
  lastOpenedAt?: string;
  openedViaProxy?: boolean;
}

export interface MailflareDnsStatus {
  routing?: { configured: boolean; missing?: string[] };
  sending?: { configured: boolean; records?: string[] };
  auth?: {
    mx?: string;
    spf?: string;
    dkim?: string;
    dmarc?: string;
  };
}

export interface MailflareDomain {
  id: string;
  hostname: string;
  status: string;
  routingStatus?: string;
  sendingProvider?: string;
  receivingProvider?: string;
  sendingEnabled?: boolean;
  routingEnabled?: boolean;
  createdAt?: string;
}

export interface MailflareMailbox {
  id: string;
  domainId: string;
  localPart: string;
  hostname: string;
  address: string;
  displayName?: string | null;
  type: "personal" | "shared";
  disabled: boolean;
  createdAt?: string;
}

export interface DomainCampaignRule {
  domain: string;
  campaigns: string[];
  updatedAt?: string;
}

export interface MailflareIntegrationPublic {
  baseUrl: string;
  mcpUrl: string;
  hasAdminKey: boolean;
  hasPersonalKey: boolean;
  hasWebhookSecret: boolean;
  inboundWebhookUrl: string;
}

export interface MailboxSmtpPublic {
  address: string;
  configured: boolean;
  gmailAddress?: string;
  senderName?: string;
  updatedAt?: string;
}

export interface InboxNote {
  id: string;
  text: string;
  author: string;
  addedAt: string;
}

export type MeetingStatus = "upcoming" | "completed" | "missed";

export interface InboxMeeting {
  id: string;
  title: string;
  when: string;
  serviceType: "Website development" | "App" | "Automation" | "Other";
  joinUrl: string;
  scheduledAt?: string;
  bookedAt?: string;
  status?: MeetingStatus;
}

export interface MeetingListItem extends InboxMeeting {
  threadId: string;
  leadName: string;
  initials: string;
  avatarTone: string;
  company: string;
  email: string;
  phone: string;
  mailbox: string;
  campaign: string;
  stage: string;
  fitScore: number;
  resolvedStatus: MeetingStatus;
  isBookedToday: boolean;
  isScheduledToday: boolean;
}

export type UserRole = "Admin" | "Manager" | "SDR";
export type UserAccountStatus = "Active" | "Invited" | "Suspended";

export interface WorkspaceUser {
  id: string;
  name: string;
  initials: string;
  avatarTone: string;
  email: string;
  role: UserRole;
  status: UserAccountStatus;
  title: string;
  assignedMailboxes: string[];
  allowedCampaigns?: string[];
  allowedSections?: NavSectionId[];
  hasPassword?: boolean;
  inviteExpiresAt?: string;
  inviteSentViaMailflare?: boolean;
  lastInviteError?: string;
  passwordHash?: string;
  inviteTokenHash?: string;
  createdAt: string;
}

export type TeamTaskStatus = "todo" | "onboarding" | "in_progress" | "complete";
export type TeamTaskPriority = "low" | "medium" | "high" | "urgent";
export type TeamTaskCategory =
  | "Onboarding"
  | "Operations"
  | "Outreach Prep"
  | "Research"
  | "General";

export interface TeamTask {
  id: string;
  title: string;
  description: string;
  status: TeamTaskStatus;
  priority: TeamTaskPriority;
  category: TeamTaskCategory;
  assigneeId: string;
  assignedById: string;
  dueDate: string;
  createdAt: string;
}

export interface TeamTaskListItem extends TeamTask {
  assigneeName: string;
  assigneeInitials: string;
  assigneeTone: string;
  assigneeRole: UserRole;
  assignedByName: string;
}

export interface ExtractedContact {
  id: string;
  type: "email" | "phone";
  value: string;
  saved: boolean;
}

export interface AiDraft {
  id: string;
  status: "pending" | "ready";
  body: string;
}

export interface InboxThread {
  id: string;
  leadName: string;
  initials: string;
  avatarTone: string;
  email: string;
  phone: string;
  company: string;
  website: string;
  linkedin: string;
  need: string;
  category?: string;
  campaign: string;
  mailbox: string;
  owner: string;
  fitScore: number;
  stage: string;
  verified: boolean;
  unread: boolean;
  tag: InboxTag;
  extraTags: string[];
  subject: string;
  time: string;
  followUpDate?: string;
  suppressed?: boolean;
  messages: InboxMessage[];
  aiDraft: AiDraft | null;
  extractedContacts: ExtractedContact[];
  notes: InboxNote[];
  meetings: InboxMeeting[];
  tasksCount: number;
}
