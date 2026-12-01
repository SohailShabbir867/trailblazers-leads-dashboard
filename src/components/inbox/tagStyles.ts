import type { InboxTag } from "@/types";

export const INBOX_TAG_STYLE: Record<
  InboxTag,
  { badge: string; dot: string }
> = {
  Positive: {
    badge: "bg-[#2a4c3c]/70 text-[#9bd9b2] border-[#4d9472]/40",
    dot: "#46ec56",
  },
  Negative: {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    dot: "#fb7185",
  },
  Neutral: {
    badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    dot: "#94a3b8",
  },
  Unsubscribe: {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    dot: "#f59e0b",
  },
  "Follow-up": {
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    dot: "#38bdf8",
  },
};
