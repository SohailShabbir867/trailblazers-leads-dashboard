import { NextRequest, NextResponse } from "next/server";
import {
  classifyInboundReply,
  extractSignatureContacts,
  mutateDb,
} from "@/lib/server/store";

/**
 * Inbound email webhook endpoint (for Cloudflare Email Worker -> App API).
 * Automatically routes to lead owner, applies keyword tagging, extracts signature contacts,
 * and creates a pending AI draft unless unsubscribed/suppressed.
 */
export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as {
      fromName?: string;
      fromEmail?: string;
      toMailbox?: string;
      subject?: string;
      body?: string;
    };

    const fromEmail = payload.fromEmail?.trim().toLowerCase();
    const toMailbox = payload.toMailbox?.trim().toLowerCase() ?? "sales@devsohail.tech";
    const bodyText = payload.body?.trim();

    if (!fromEmail || !bodyText) {
      return NextResponse.json(
        { error: "fromEmail and body are required" },
        { status: 400 }
      );
    }

    const { tag, suppressed } = classifyInboundReply(bodyText);
    const extracted = extractSignatureContacts(bodyText);

    const thread = await mutateDb((db) => {
      const existing = db.threads.find(
        (t) => t.email.toLowerCase() === fromEmail
      );

      if (existing) {
        existing.unread = true;
        existing.time = "Just now";
        existing.tag = tag;
        if (suppressed) {
          existing.suppressed = true;
          existing.stage = "Suppressed";
          existing.aiDraft = null;
        } else {
          existing.aiDraft = {
            id: `draft-${Date.now()}`,
            status: "ready",
            body: `Hi ${existing.leadName.split(" ")[0]} — thanks for your reply! Happy to share details or book a quick 15-min call here: cal.com/devsohail/discovery`,
          };
        }

        existing.messages.push({
          id: `m-${Date.now()}`,
          senderName: payload.fromName?.trim() || existing.leadName,
          senderEmail: fromEmail,
          direction: "inbound",
          mailbox: toMailbox,
          time: "Just now",
          body: bodyText,
        });

        for (const ph of extracted.phones) {
          if (!existing.extractedContacts.some((c) => c.value === ph)) {
            existing.extractedContacts.push({
              id: `ec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              type: "phone",
              value: ph,
              saved: false,
            });
          }
        }
        return existing;
      }

      const name = payload.fromName?.trim() || fromEmail.split("@")[0];
      const initials = name
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2) || "LD";

      const newThread = {
        id: `thr-${Date.now()}`,
        leadName: name,
        initials,
        avatarTone: "bg-[#1a3326] text-[#bcff01] border-[#bcff01]/40",
        email: fromEmail,
        phone: extracted.phones[0] ?? "—",
        company: fromEmail.split("@")[1]?.split(".")[0] ?? "Inbound Lead",
        website: fromEmail.split("@")[1] ?? "—",
        linkedin: "—",
        need: "Inbound inquiry",
        campaign: "Inbound Routing",
        mailbox: toMailbox,
        owner: "Sohail Shabbir",
        fitScore: 78,
        stage: suppressed ? "Suppressed" : "Interested",
        verified: true,
        unread: true,
        tag,
        extraTags: [],
        suppressed,
        subject: payload.subject?.trim() || "New inbound inquiry",
        time: "Just now",
        messages: [
          {
            id: `m-${Date.now()}`,
            senderName: name,
            senderEmail: fromEmail,
            direction: "inbound" as const,
            mailbox: toMailbox,
            time: "Just now",
            body: bodyText,
          },
        ],
        aiDraft: suppressed
          ? null
          : {
              id: `draft-${Date.now()}`,
              status: "ready" as const,
              body: `Hi ${name.split(" ")[0]} — thanks for reaching out! Happy to discuss how our team can help. Feel free to grab a 15-min slot here: cal.com/devsohail/discovery`,
            },
        extractedContacts: extracted.phones.map((ph, idx) => ({
          id: `ec-${Date.now()}-${idx}`,
          type: "phone" as const,
          value: ph,
          saved: false,
        })),
        notes: [],
        meetings: [],
        tasksCount: 0,
      };

      db.threads.unshift(newThread);
      return newThread;
    });

    return NextResponse.json({ thread }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
