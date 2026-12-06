import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_CAMPAIGN_TYPES } from "@/config/inbox";
import {
  listMailflareMailboxes,
  resolveMailflareConfig,
} from "@/lib/server/mailflare";
import { readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const mailbox = request.nextUrl.searchParams.get("mailbox");
  const campaign = request.nextUrl.searchParams.get("campaign");
  const tag = request.nextUrl.searchParams.get("tag");

  const db = await readDb();
  const config = resolveMailflareConfig(db.mailflareIntegration);
  const mfMailboxes = config.adminApiKey
    ? (await listMailflareMailboxes(config)).mailboxes
    : [];

  const mailboxAddresses = Array.from(
    new Set([
      ...mfMailboxes.filter((m) => !m.disabled).map((m) => m.address),
      ...db.threads.map((t) => t.mailbox),
    ])
  );

  let threads = db.threads;

  if (mailbox && mailbox !== "All mailboxes") {
    const domain = mailbox.split("@")[1]?.toLowerCase() ?? "";
    const allowedCampaigns = domain ? db.domainCampaignRules[domain] : undefined;
    threads = threads.filter((t) => {
      if (t.mailbox !== mailbox) return false;
      if (
        Array.isArray(allowedCampaigns) &&
        allowedCampaigns.length > 0 &&
        !allowedCampaigns.includes(t.campaign)
      ) {
        return false;
      }
      return true;
    });
  }

  if (campaign && campaign !== "All campaigns") {
    threads = threads.filter((t) => t.campaign === campaign);
  }

  if (tag && tag !== "All") {
    threads = threads.filter((t) => t.tag === tag);
  }

  const availableCampaigns = Array.from(
    new Set([
      ...DEFAULT_CAMPAIGN_TYPES,
      ...(db.customCampaignTypes ?? []),
      ...Object.values(db.domainCampaignRules ?? {}).flat(),
      ...db.threads.map((t) => t.campaign),
    ])
  );

  return NextResponse.json({
    threads,
    totalCount: db.threads.length,
    unreadCount: db.threads.filter((t) => t.unread).length,
    mailboxes: mailboxAddresses,
    mailflareMailboxes: mfMailboxes,
    domainCampaignRules: db.domainCampaignRules,
    availableCampaigns,
    hasPersonalSendKey: Boolean(config.personalApiKey),
    updatedAt: db.updatedAt,
  });
}
