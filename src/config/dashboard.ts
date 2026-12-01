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
  "RoomBridge",
  "Client Acquisition",
  "Re-engagement",
  "Enterprise Q3",
] as const;

export type CampaignFilter = (typeof CAMPAIGN_FILTERS)[number];

export const CAMPAIGN_SCALE: Record<CampaignFilter, number> = {
  "All campaigns": 1,
  RoomBridge: 0.42,
  "Client Acquisition": 0.36,
  "Re-engagement": 0.18,
  "Enterprise Q3": 0.28,
};

export const KPI_BY_FILTER: Record<CampaignFilter, KpiMetric[]> = {
  "All campaigns": [
    { label: "Total leads", value: "1,284", delta: "+8.6%", icon: Users },
    { label: "Emails sent", value: "8,492", delta: "+14.2%", icon: Mail },
    {
      label: "Reply rate",
      value: "23.8%",
      delta: "+4.2%",
      icon: CornerUpLeft,
    },
    { label: "Qualified", value: "312", delta: "+11.8%", icon: ShieldCheck },
    { label: "Meetings", value: "46", delta: "+9.1%", icon: Calendar },
    { label: "Pipeline", value: "$184.6K", delta: "+12.4%", icon: Briefcase },
  ],
  RoomBridge: [
    { label: "Total leads", value: "418", delta: "+11.2%", icon: Users },
    { label: "Emails sent", value: "4,210", delta: "+18.4%", icon: Mail },
    {
      label: "Reply rate",
      value: "28.4%",
      delta: "+6.1%",
      icon: CornerUpLeft,
    },
    { label: "Qualified", value: "148", delta: "+15.0%", icon: ShieldCheck },
    { label: "Meetings", value: "21", delta: "+10.5%", icon: Calendar },
    { label: "Pipeline", value: "$72.4K", delta: "+14.8%", icon: Briefcase },
  ],
  "Client Acquisition": [
    { label: "Total leads", value: "492", delta: "+7.4%", icon: Users },
    { label: "Emails sent", value: "4,282", delta: "+12.1%", icon: Mail },
    {
      label: "Reply rate",
      value: "19.2%",
      delta: "+3.4%",
      icon: CornerUpLeft,
    },
    { label: "Qualified", value: "164", delta: "+9.8%", icon: ShieldCheck },
    { label: "Meetings", value: "18", delta: "+8.2%", icon: Calendar },
    { label: "Pipeline", value: "$68.2K", delta: "+11.0%", icon: Briefcase },
  ],
  "Re-engagement": [
    { label: "Total leads", value: "210", delta: "+4.1%", icon: Users },
    { label: "Emails sent", value: "1,840", delta: "+6.9%", icon: Mail },
    {
      label: "Reply rate",
      value: "12.7%",
      delta: "+1.9%",
      icon: CornerUpLeft,
    },
    { label: "Qualified", value: "52", delta: "+5.4%", icon: ShieldCheck },
    { label: "Meetings", value: "9", delta: "+4.8%", icon: Calendar },
    { label: "Pipeline", value: "$22.0K", delta: "+6.2%", icon: Briefcase },
  ],
  "Enterprise Q3": [
    { label: "Total leads", value: "164", delta: "+9.3%", icon: Users },
    { label: "Emails sent", value: "2,940", delta: "+10.5%", icon: Mail },
    {
      label: "Reply rate",
      value: "16.4%",
      delta: "+2.8%",
      icon: CornerUpLeft,
    },
    { label: "Qualified", value: "88", delta: "+8.6%", icon: ShieldCheck },
    { label: "Meetings", value: "14", delta: "+7.5%", icon: Calendar },
    { label: "Pipeline", value: "$54.0K", delta: "+13.1%", icon: Briefcase },
  ],
};

export const SENTIMENT_SERIES_META = [
  {
    key: "positive" as const,
    label: "Positive",
    color: "#bcff01",
    fillId: "grad-positive",
    delta: "+14.2%",
  },
  {
    key: "neutral" as const,
    label: "Neutral",
    color: "#38bdf8",
    fillId: "grad-neutral",
    delta: "+3.1%",
  },
  {
    key: "negative" as const,
    label: "Negative",
    color: "#fb7185",
    fillId: "grad-negative",
    delta: "-4.8%",
  },
];

export const BASE_SENTIMENT_SERIES: Record<TimeframeKey, SentimentDataPoint[]> =
  {
    "7D": [
      { label: "Mon", positive: 42, neutral: 24, negative: 14 },
      { label: "Tue", positive: 58, neutral: 28, negative: 12 },
      { label: "Wed", positive: 51, neutral: 31, negative: 16 },
      { label: "Thu", positive: 74, neutral: 34, negative: 15 },
      { label: "Fri", positive: 89, neutral: 39, negative: 19 },
      { label: "Sat", positive: 64, neutral: 26, negative: 11 },
      { label: "Sun", positive: 82, neutral: 32, negative: 13 },
    ],
    "14D": [
      { label: "Nov 18", positive: 34, neutral: 21, negative: 14 },
      { label: "Nov 20", positive: 45, neutral: 24, negative: 15 },
      { label: "Nov 22", positive: 39, neutral: 26, negative: 13 },
      { label: "Nov 24", positive: 56, neutral: 29, negative: 16 },
      { label: "Nov 26", positive: 63, neutral: 31, negative: 14 },
      { label: "Nov 28", positive: 78, neutral: 36, negative: 17 },
      { label: "Nov 30", positive: 72, neutral: 33, negative: 13 },
      { label: "Dec 01", positive: 91, neutral: 38, negative: 15 },
    ],
    "30D": [
      { label: "W1", positive: 148, neutral: 86, negative: 49 },
      { label: "W2", positive: 184, neutral: 98, negative: 46 },
      { label: "W3", positive: 216, neutral: 109, negative: 44 },
      { label: "W4", positive: 248, neutral: 114, negative: 39 },
      { label: "Now", positive: 279, neutral: 122, negative: 36 },
    ],
  };

export const PIPELINE_STAGES = [
  { label: "New", count: 524, pct: 86, color: "#38bdf8" },
  { label: "Contacted", count: 318, pct: 66, color: "#bdff00" },
  { label: "Qualified", count: 176, pct: 46, color: "#a78bfa" },
  { label: "Proposal", count: 92, pct: 30, color: "#f59e0b" },
  { label: "Won", count: 38, pct: 18, color: "#a3e635" },
];

export const CAMPAIGN_ROWS = [
  {
    name: "RoomBridge",
    sent: "4,210",
    reply: "28.4%",
    replyColor: "text-[#c1ed38]",
    qualified: "148",
  },
  {
    name: "Client Acquisition",
    sent: "4,282",
    reply: "19.2%",
    replyColor: "text-[#38bdf8]",
    qualified: "164",
  },
  {
    name: "Re-engagement",
    sent: "1,840",
    reply: "12.7%",
    replyColor: "text-[#f59e0b]",
    qualified: "52",
  },
  {
    name: "Enterprise Q3",
    sent: "2,940",
    reply: "16.4%",
    replyColor: "text-[#a78bfa]",
    qualified: "88",
  },
];

export const UPCOMING_MEETINGS = [
  {
    day: "TODAY",
    time: "3:00 PM",
    company: "Acme Corp",
    topic: "Renewal call",
    isToday: true,
  },
  {
    day: "TUE",
    time: "11:30 AM",
    company: "Nova Labs",
    topic: "Product demo",
    isToday: false,
  },
  {
    day: "WED",
    time: "2:00 PM",
    company: "Pixel Works",
    topic: "Discovery call",
    isToday: false,
  },
  {
    day: "THU",
    time: "4:30 PM",
    company: "Northstar",
    topic: "Strategy review",
    isToday: false,
  },
  {
    day: "FRI",
    time: "10:00 AM",
    company: "Orbit Systems",
    topic: "Proposal review",
    isToday: false,
  },
];

export const RECENT_ACTIVITY = [
  { text: "Alex replied to renewal email", time: "2m ago" },
  { text: "Sarah imported 128 new leads", time: "18m ago" },
  { text: "Campaign reached 1,000 sends", time: "42m ago" },
  { text: "Jordan moved lead to Qualified", time: "1h ago" },
];

export const INITIAL_TASKS = [
  { id: "t1", label: "Follow up 12 warm leads", done: true },
  { id: "t2", label: "Review 8 AI drafts", done: false },
  { id: "t3", label: "Assign 128 imported leads", done: false },
  { id: "t4", label: "Prepare Thursday report", done: false },
];
