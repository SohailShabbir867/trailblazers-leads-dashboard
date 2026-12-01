import type { NotificationItem } from "@/types";

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Warm reply in Queue",
    detail: "Acme Dental replied via sales@devsohail.tech — tagged Interested.",
    time: "4m ago",
    unread: true,
  },
  {
    id: "n2",
    title: "AI draft ready for review",
    detail: "Pending draft generated for Alex Carter. Awaiting Send or Edit.",
    time: "12m ago",
    unread: true,
  },
  {
    id: "n3",
    title: "Mailbox warm-up healthy",
    detail: "sales@devsohail.tech & info@glome.tech — 0.9% bounce rate.",
    time: "1h ago",
    unread: false,
  },
];
