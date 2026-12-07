import { connection, NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_CAMPAIGN_TYPES,
  DEFAULT_LEAD_CATEGORIES,
} from "@/config/inbox";
import {
  filterThreadsForUser,
  getAuthenticatedUser,
} from "@/lib/server/auth";
import {
  listMailflareMailboxes,
  resolveMailflareConfig,
} from "@/lib/server/mailflare";
import { mutateDb, readDb, resolveActiveUser } from "@/lib/server/store";
import type { InboxThread } from "@/types";

interface LeadImportItem {
  leadName?: string;
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  website?: string;
  linkedin?: string;
  need?: string;
  category?: string;
  campaign?: string;
  mailbox?: string;
  stage?: string;
}

const AVATAR_TONES = [
  "bg-[#1a3326] text-[#bcff01] border-[#bcff01]/40",
  "bg-[#1a243b] text-[#7dd3fc] border-[#38bdf8]/40",
  "bg-[#2e2414] text-[#fbbf24] border-amber-400/35",
  "bg-[#251f38] text-[#c4b5fd] border-violet-400/35",
];

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function pickMailboxForCampaign(
  campaign: string,
  domainRules: Record<string, string[]>,
  mailboxes: string[]
): string {
  const matchedDomain = Object.entries(domainRules).find(([, camps]) =>
    camps.includes(campaign)
  )?.[0];

  if (matchedDomain) {
    const found = mailboxes.find(
      (m) => m.split("@")[1]?.toLowerCase() === matchedDomain.toLowerCase()
    );
    if (found) return found;
    return `contact@${matchedDomain}`;
  }

  return (
    mailboxes[0] ||
    (campaign === "RoomBridge Hostels"
      ? "support@roombridge.site"
      : "contact@devsohail.tech")
  );
}

export async function GET(request: NextRequest) {
  await connection();
  const db = await readDb();
  const { user, needsBootstrap } = await getAuthenticatedUser(db, request);
  if (!needsBootstrap && !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scopedLeads = filterThreadsForUser(db.threads, user);
  const config = resolveMailflareConfig(db.mailflareIntegration);
  const mfMailboxes = config.adminApiKey
    ? (await listMailflareMailboxes(config)).mailboxes
    : [];

  const mailboxes = Array.from(
    new Set([
      ...mfMailboxes.filter((m) => !m.disabled).map((m) => m.address),
      "contact@devsohail.tech",
      "support@roombridge.site",
      ...scopedLeads.map((t) => t.mailbox),
    ])
  );

  const availableCampaigns = Array.from(
    new Set([
      ...DEFAULT_CAMPAIGN_TYPES,
      ...(db.customCampaignTypes ?? []),
      ...Object.values(db.domainCampaignRules ?? {}).flat(),
      ...scopedLeads.map((t) => t.campaign),
    ])
  );

  const availableCategories = Array.from(
    new Set([
      ...DEFAULT_LEAD_CATEGORIES,
      ...scopedLeads
        .map((t) => t.category?.trim())
        .filter((c): c is string => Boolean(c)),
    ])
  );

  return NextResponse.json({
    leads: scopedLeads,
    mailboxes,
    domainCampaignRules: db.domainCampaignRules,
    availableCampaigns,
    availableCategories,
    summary: {
      total: scopedLeads.length,
      byCampaign: Object.fromEntries(
        availableCampaigns.map((c) => [
          c,
          scopedLeads.filter((t) => t.campaign === c).length,
        ])
      ),
      byCategory: Object.fromEntries(
        availableCategories.map((cat) => [
          cat,
          scopedLeads.filter(
            (t) => (t.category?.trim() || "Uncategorized") === cat
          ).length,
        ])
      ),
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      leads?: LeadImportItem[];
      defaultCampaign?: string;
      defaultMailbox?: string;
    };

    const rawItems = Array.isArray(body.leads) ? body.leads : [body as LeadImportItem];
    const snapshot = await readDb();
    const config = resolveMailflareConfig(snapshot.mailflareIntegration);
    const mfMailboxes = config.adminApiKey
      ? (await listMailflareMailboxes(config)).mailboxes.map((m) => m.address)
      : [];
    const activeUser = resolveActiveUser(snapshot);

    const result = await mutateDb((db) => {
      let added = 0;
      let skipped = 0;
      const fallbackCampaign =
        body.defaultCampaign?.trim() || "Software Services";

      rawItems.forEach((item, idx) => {
        const email = item.email?.trim().toLowerCase();
        if (!email || !email.includes("@")) {
          skipped += 1;
          return;
        }
        if (db.threads.some((t) => t.email.toLowerCase() === email)) {
          skipped += 1;
          return;
        }

        const campaign = item.campaign?.trim() || fallbackCampaign;
        const mailbox =
          item.mailbox?.trim().toLowerCase() ||
          body.defaultMailbox?.trim().toLowerCase() ||
          pickMailboxForCampaign(campaign, db.domainCampaignRules, mfMailboxes);

        const name =
          item.leadName?.trim() ||
          item.name?.trim() ||
          email.split("@")[0].replace(/[._-]+/g, " ");

        const newLead: InboxThread = {
          id: `thr-${Date.now()}-${idx}`,
          leadName: name,
          initials: makeInitials(name),
          avatarTone: AVATAR_TONES[(db.threads.length + idx) % AVATAR_TONES.length],
          email,
          phone: item.phone?.trim() || "—",
          company:
            item.company?.trim() ||
            email.split("@")[1]?.split(".")[0] ||
            "Prospect",
          website: item.website?.trim() || email.split("@")[1] || "—",
          linkedin: item.linkedin?.trim() || "—",
          need:
            item.need?.trim() ||
            (campaign === "RoomBridge Hostels"
              ? "Hostel registration on RoomBridge"
              : "Website, software, app or design service"),
          category:
            item.category?.trim() ||
            (campaign === "RoomBridge Hostels"
              ? "Hostel Onboarding"
              : "Website & Software"),
          campaign,
          mailbox,
          owner: activeUser.name,
          fitScore: 85,
          stage: item.stage?.trim() || "New",
          verified: true,
          unread: false,
          tag: "Neutral",
          extraTags: [],
          subject:
            campaign === "RoomBridge Hostels"
              ? `Registering ${item.company?.trim() || "your hostel"} on RoomBridge`
              : `Software & web inquiry — ${item.company?.trim() || name}`,
          time: "Imported",
          messages: [],
          aiDraft: null,
          extractedContacts: [],
          notes: [],
          meetings: [],
          tasksCount: 0,
        };

        db.threads.unshift(newLead);
        added += 1;
      });

      return { added, skipped, leads: db.threads };
    });

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid lead import payload" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      threadId?: string;
      campaign?: string;
      category?: string;
      mailbox?: string;
      stage?: string;
      need?: string;
      company?: string;
    };

    if (!body.threadId) {
      return NextResponse.json(
        { error: "threadId is required" },
        { status: 400 }
      );
    }

    const updated = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === body.threadId);
      if (!target) return null;

      if (body.campaign?.trim()) {
        target.campaign = body.campaign.trim();
        if (!body.mailbox) {
          // Auto-align mailbox domain if current domain doesn't handle new campaign
          const domain = target.mailbox.split("@")[1]?.toLowerCase() ?? "";
          const rules = db.domainCampaignRules[domain];
          if (Array.isArray(rules) && rules.length > 0 && !rules.includes(target.campaign)) {
            target.mailbox = pickMailboxForCampaign(
              target.campaign,
              db.domainCampaignRules,
              ["contact@devsohail.tech", "support@roombridge.site"]
            );
          }
        }
      }
      if (body.mailbox?.trim()) {
        target.mailbox = body.mailbox.trim().toLowerCase();
      }
      if (body.category?.trim()) target.category = body.category.trim();
      if (body.stage?.trim()) target.stage = body.stage.trim();
      if (body.need?.trim()) target.need = body.need.trim();
      if (body.company?.trim()) target.company = body.company.trim();

      return { lead: target, leads: db.threads };
    });

    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Invalid update payload" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const clearAll = request.nextUrl.searchParams.get("clearAll") === "true";

  const result = await mutateDb((db) => {
    if (clearAll) {
      db.threads = [];
      db.upcomingMeetings = [];
      return { leads: [] };
    }
    if (id) {
      db.threads = db.threads.filter((t) => t.id !== id);
    }
    return { leads: db.threads };
  });

  return NextResponse.json(result);
}
