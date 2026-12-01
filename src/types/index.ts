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
