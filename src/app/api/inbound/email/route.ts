import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { resolveMailflareConfig } from "@/lib/server/mailflare";
import {
  classifyInboundReply,
  extractSignatureContacts,
  mutateDb,
  readDb,
} from "@/lib/server/store";

function parseEmailAddress(raw?: string): { email?: string; name?: string } {
  if (!raw) return {};
  const angleMatch = raw.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].trim(),
      email: angleMatch[2].trim().toLowerCase(),
    };
  }
  return { email: raw.trim().toLowerCase() };
}

function verifyWebhookRequest(
  request: NextRequest,
  rawBody: string,
  secret: string
): boolean {
  if (!secret) return true;

  const headerSecret = request.headers.get("x-webhook-secret")?.trim();
  if (headerSecret && headerSecret === secret) return true;

  const auth = request.headers.get("authorization")?.trim();
  if (auth === `Bearer ${secret}`) return true;

  const sig =
    request.headers.get("x-email-platform-signature")?.trim() ||
    request.headers.get("x-mailflare-signature")?.trim() ||
    request.headers.get("x-signature")?.trim();
  if (sig) {
    const cleanSig = sig.replace(/^sha256=/i, "").toLowerCase();
    const expected = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex")
      .toLowerCase();
    const a = Buffer.from(cleanSig);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  return false;
}

/**
 * Inbound email webhook endpoint (Mailflare webhook & Cloudflare Email Worker).
 * Verifies webhook secret when configured, routes by domain-to-campaign rules,
 * classifies reply intent, extracts signature contacts, and generates an AI draft.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const snapshot = await readDb();
    const config = resolveMailflareConfig(snapshot.mailflareIntegration);

    if (!verifyWebhookRequest(request, rawBody, config.webhookSecret)) {
      return NextResponse.json(
        { error: "Invalid webhook signature or secret" },
        { status: 401 }
      );
    }

    const rawJson = JSON.parse(rawBody) as {
      type?: string;
      event?: string;
      test?: boolean;
      fromName?: string;
      fromEmail?: string;
      toMailbox?: string;
      subject?: string;
      body?: string;
      text?: string;
      data?: {
        messageId?: string;
        threadId?: string;
        from?: string;
        to?: string | string[];
        subject?: string;
        text?: string;
        body?: string;
      };
    };

    if (rawJson.test === true) {
      return NextResponse.json({
        ok: true,
        test: true,
        event: rawJson.type ?? rawJson.event ?? "message.inbound",
      });
    }

    const eventKind = (rawJson.type ?? rawJson.event ?? "").toLowerCase();
    if (
      eventKind &&
      eventKind !== "message.inbound" &&
      eventKind !== "email.received"
    ) {
      return NextResponse.json({ ok: true, ignored: eventKind });
    }

    // Support both direct Lead Desk JSON and Mailflare `message.inbound` envelopes
    const parsedFrom = parseEmailAddress(rawJson.data?.from);
    const rawTo = Array.isArray(rawJson.data?.to)
      ? rawJson.data?.to[0]
      : rawJson.data?.to;
    const parsedTo = parseEmailAddress(rawTo);

    const fromEmail =
      rawJson.fromEmail?.trim().toLowerCase() || parsedFrom.email;
    const fromName = rawJson.fromName?.trim() || parsedFrom.name;
    const toMailbox =
      rawJson.toMailbox?.trim().toLowerCase() ||
      parsedTo.email ||
      "contact@devsohail.tech";
    const subjectText =
      rawJson.subject?.trim() ||
      rawJson.data?.subject?.trim() ||
      "New inbound inquiry";
    const explicitBody =
      rawJson.body?.trim() ||
      rawJson.text?.trim() ||
      rawJson.data?.text?.trim() ||
      rawJson.data?.body?.trim();
    const isMailflareMetadataOnly =
      !explicitBody && Boolean(rawJson.data?.messageId && fromEmail);

    if (!fromEmail || (!explicitBody && !isMailflareMetadataOnly)) {
      return NextResponse.json(
        { error: "fromEmail and body are required" },
        { status: 400 }
      );
    }

    const bodyText =
      explicitBody ||
      `Inbound reply received via Mailflare (Subject: ${subjectText}). Open Mailflare Webmail (${config.baseUrl}) for full message details (ID: ${rawJson.data?.messageId}).`;

    const { tag, suppressed } = classifyInboundReply(bodyText);
    const extracted = extractSignatureContacts(bodyText);

    const thread = await mutateDb((db) => {
      const domain = toMailbox.split("@")[1]?.toLowerCase() ?? "";
      const mappedCampaign =
        (domain && db.domainCampaignRules[domain]?.[0]) || "Inbound Routing";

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
          senderName: fromName || existing.leadName,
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

      const name = fromName || fromEmail.split("@")[0];
      const initials =
        name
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
        campaign: mappedCampaign,
        mailbox: toMailbox,
        owner: "Sohail Shabbir",
        fitScore: 78,
        stage: suppressed ? "Suppressed" : "Interested",
        verified: true,
        unread: true,
        tag,
        extraTags: [],
        suppressed,
        subject: subjectText,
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
