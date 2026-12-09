import type { InboxMessage, InboxThread } from "@/types";

export interface ThreadOpenSummary {
  sentCount: number;
  totalOpens: number;
  hasOpened: boolean;
  proxyOnly: boolean;
  lastOpenedAt?: string;
  firstOpenedAt?: string;
}

export function isDeliveredOutbound(msg: InboxMessage): boolean {
  return (
    msg.direction === "outbound" &&
    msg.deliveryStatus !== "failed" &&
    msg.deliveryStatus !== "local_only"
  );
}

export function getThreadOpenSummary(thread: InboxThread): ThreadOpenSummary {
  const sentOutbound = thread.messages.filter(isDeliveredOutbound);
  const openedMessages = sentOutbound.filter((m) => (m.openCount ?? 0) > 0);
  const totalOpens = sentOutbound.reduce(
    (sum, m) => sum + (m.openCount ?? 0),
    0
  );

  let firstOpenedAt: string | undefined;
  let lastOpenedAt: string | undefined;
  for (const m of openedMessages) {
    if (
      m.firstOpenedAt &&
      (!firstOpenedAt || m.firstOpenedAt < firstOpenedAt)
    ) {
      firstOpenedAt = m.firstOpenedAt;
    }
    if (m.lastOpenedAt && (!lastOpenedAt || m.lastOpenedAt > lastOpenedAt)) {
      lastOpenedAt = m.lastOpenedAt;
    }
  }

  return {
    sentCount: sentOutbound.length,
    totalOpens,
    hasOpened: totalOpens > 0,
    proxyOnly:
      openedMessages.length > 0 &&
      openedMessages.every((m) => Boolean(m.openedViaProxy)),
    firstOpenedAt,
    lastOpenedAt,
  };
}

export function formatOpenTimestamp(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
