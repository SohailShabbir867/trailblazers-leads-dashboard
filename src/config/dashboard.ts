import {
  Users,
  Mail,
  CornerUpLeft,
  ShieldCheck,
  Calendar,
  Briefcase,
} from "lucide-react";
import type { KpiMetric, SentimentDataPoint, TimeframeKey } from "@/types";

export const CAMPAIGN_FILTERS = [
  "All campaigns",
  "RoomBridge Hostels",
  "Software Services",
] as const;

export type CampaignFilter = string;

export const CAMPAIGN_SCALE: Record<string, number> = {
  "All campaigns": 1,
  "RoomBridge Hostels": 0.5,
  "Software Services": 0.5,
};

export const EMPTY_KPIS: KpiMetric[] = [
  { label: "Total leads", value: "0", delta: "Live", icon: Users },
  { label: "Emails sent", value: "0", delta: "Live", icon: Mail },
  { label: "Reply rate", value: "0%", delta: "Live", icon: CornerUpLeft },
  { label: "Qualified", value: "0", delta: "Live", icon: ShieldCheck },
  { label: "Meetings", value: "0", delta: "Live", icon: Calendar },
  { label: "Unread", value: "0", delta: "Live", icon: Briefcase },
];

export const SENTIMENT_SERIES_META = [
  {
    key: "positive" as const,
    label: "Positive",
    color: "#bcff01",
    fillId: "grad-positive",
    delta: "Live",
  },
  {
    key: "neutral" as const,
    label: "Neutral",
    color: "#38bdf8",
    fillId: "grad-neutral",
    delta: "Live",
  },
  {
    key: "negative" as const,
    label: "Negative",
    color: "#fb7185",
    fillId: "grad-negative",
    delta: "Live",
  },
];

export const BASE_SENTIMENT_SERIES: Record<TimeframeKey, SentimentDataPoint[]> =
  {
    "7D": [
      { label: "Mon", positive: 0, neutral: 0, negative: 0 },
      { label: "Tue", positive: 0, neutral: 0, negative: 0 },
      { label: "Wed", positive: 0, neutral: 0, negative: 0 },
      { label: "Thu", positive: 0, neutral: 0, negative: 0 },
      { label: "Fri", positive: 0, neutral: 0, negative: 0 },
      { label: "Sat", positive: 0, neutral: 0, negative: 0 },
      { label: "Sun", positive: 0, neutral: 0, negative: 0 },
    ],
    "14D": [
      { label: "D-14", positive: 0, neutral: 0, negative: 0 },
      { label: "D-10", positive: 0, neutral: 0, negative: 0 },
      { label: "D-7", positive: 0, neutral: 0, negative: 0 },
      { label: "D-4", positive: 0, neutral: 0, negative: 0 },
      { label: "Today", positive: 0, neutral: 0, negative: 0 },
    ],
    "30D": [
      { label: "W1", positive: 0, neutral: 0, negative: 0 },
      { label: "W2", positive: 0, neutral: 0, negative: 0 },
      { label: "W3", positive: 0, neutral: 0, negative: 0 },
      { label: "W4", positive: 0, neutral: 0, negative: 0 },
      { label: "Now", positive: 0, neutral: 0, negative: 0 },
    ],
  };

export const PIPELINE_STAGES = [
  { label: "New", count: 0, pct: 0, color: "#38bdf8" },
  { label: "Contacted", count: 0, pct: 0, color: "#bdff00" },
  { label: "Qualified", count: 0, pct: 0, color: "#a78bfa" },
  { label: "Meeting", count: 0, pct: 0, color: "#f59e0b" },
  { label: "Won", count: 0, pct: 0, color: "#a3e635" },
];

export const CAMPAIGN_ROWS: {
  name: string;
  sent: string;
  reply: string;
  replyColor: string;
  qualified: string;
}[] = [
  {
    name: "RoomBridge Hostels",
    sent: "0",
    reply: "0%",
    replyColor: "text-[#c1ed38]",
    qualified: "0",
  },
  {
    name: "Software Services",
    sent: "0",
    reply: "0%",
    replyColor: "text-[#38bdf8]",
    qualified: "0",
  },
];

export const UPCOMING_MEETINGS: {
  day: string;
  time: string;
  company: string;
  topic: string;
  isToday: boolean;
}[] = [];

export const RECENT_ACTIVITY: { text: string; time: string }[] = [];

export const INITIAL_TASKS: { id: string; label: string; done: boolean }[] = [];
