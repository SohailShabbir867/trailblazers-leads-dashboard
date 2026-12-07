import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_CAMPAIGN_TYPES } from "@/config/inbox";
import { requireWorkspaceSession } from "@/lib/server/auth";
import {
  connectMailflareDomain,
  createMailflareMailbox,
  listMailflareDomains,
  listMailflareMailboxes,
  resolveMailflareConfig,
  setupMailflareDns,
  toPublicMailflareConfig,
} from "@/lib/server/mailflare";
import {
  normalizeAppPassword,
  toPublicMailboxSmtpMap,
  verifyGmailSmtp,
} from "@/lib/server/smtp";
import { mutateDb, readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const db = await readDb();
  const session = await requireWorkspaceSession(db, request);
  if (!session.ok) {
    return NextResponse.json(
      { error: session.error },
      { status: session.status }
    );
  }
  const config = resolveMailflareConfig(db.mailflareIntegration);

  const [domainsRes, mailboxesRes] = await Promise.all([
    listMailflareDomains(config),
    listMailflareMailboxes(config),
  ]);

  const domains = domainsRes.data?.domains ?? [];
  const dns = domainsRes.data?.dns ?? {};
  const mailboxes = mailboxesRes.mailboxes;
  const mailflareError = !domainsRes.ok
    ? domainsRes.error
    : !mailboxesRes.ok
      ? mailboxesRes.error
      : null;

  const availableCampaigns = Array.from(
    new Set([
      ...DEFAULT_CAMPAIGN_TYPES,
      ...(db.customCampaignTypes ?? []),
      ...Object.values(db.domainCampaignRules ?? {}).flat(),
    ])
  );

  return NextResponse.json({
    domains,
    dns,
    mailboxes,
    mailboxSmtp: toPublicMailboxSmtpMap(db.mailboxSmtp),
    domainCampaignRules: db.domainCampaignRules,
    availableCampaigns,
    integration: toPublicMailflareConfig(config, request.nextUrl.origin),
    mailflareError,
  });
}

export async function POST(request: NextRequest) {
  try {
    const db = await readDb();
    const session = await requireWorkspaceSession(db, request, {
      adminOnly: true,
    });
    if (!session.ok) {
      return NextResponse.json(
        { error: session.error },
        { status: session.status }
      );
    }

    const config = resolveMailflareConfig(db.mailflareIntegration);
    const body = (await request.json()) as {
      action?: "create_mailbox" | "connect_domain" | "setup_dns";
      domainId?: string;
      localPart?: string;
      displayName?: string;
      type?: "personal" | "shared";
      hostname?: string;
      enableRouting?: boolean;
      enableSending?: boolean;
      replaceMxRecords?: boolean;
      record?: "mx" | "spf" | "dkim" | "dmarc";
      gmailAddress?: string;
      appPassword?: string;
    };

    if (body.action === "connect_domain") {
      const hostname = body.hostname?.trim().toLowerCase();
      if (!hostname) {
        return NextResponse.json(
          { error: "Domain hostname is required" },
          { status: 400 }
        );
      }
      const res = await connectMailflareDomain(config, {
        hostname,
        enableRouting: body.enableRouting ?? true,
        enableSending: body.enableSending ?? true,
        replaceMxRecords: body.replaceMxRecords ?? false,
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: res.error ?? "Failed to connect domain in Mailflare" },
          { status: res.status || 400 }
        );
      }
      await mutateDb((draft) => {
        if (!draft.domainCampaignRules[hostname]) {
          draft.domainCampaignRules[hostname] = [];
        }
      });
      return NextResponse.json(res.data ?? { ok: true }, { status: 201 });
    }

    if (body.action === "setup_dns") {
      if (!body.domainId || !body.record) {
        return NextResponse.json(
          { error: "domainId and record are required" },
          { status: 400 }
        );
      }
      const res = await setupMailflareDns(config, body.domainId, body.record);
      if (!res.ok) {
        return NextResponse.json(
          { error: res.error ?? "DNS setup failed" },
          { status: res.status || 400 }
        );
      }
      return NextResponse.json(res.data ?? { ok: true });
    }

    // Default: create_mailbox
    const localPart = body.localPart?.trim().toLowerCase();
    if (!body.domainId || !localPart) {
      return NextResponse.json(
        { error: "domainId and localPart are required" },
        { status: 400 }
      );
    }

    const gmailAddress = body.gmailAddress?.trim().toLowerCase();
    const appPassword = body.appPassword?.trim()
      ? normalizeAppPassword(body.appPassword)
      : "";

    if ((gmailAddress && !appPassword) || (!gmailAddress && appPassword)) {
      return NextResponse.json(
        {
          error:
            "Provide both Gmail address and 16-character App Password, or leave both blank.",
        },
        { status: 400 }
      );
    }

    if (gmailAddress && appPassword) {
      const check = await verifyGmailSmtp(gmailAddress, appPassword);
      if (!check.ok) {
        return NextResponse.json(
          { error: `Gmail App Password check failed: ${check.error}` },
          { status: 400 }
        );
      }
    }

    const res = await createMailflareMailbox(config, {
      domainId: body.domainId,
      localPart,
      displayName: body.displayName,
      type: body.type ?? "personal",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: res.error ?? "Unable to create mailbox in Mailflare" },
        { status: res.status || 400 }
      );
    }

    if (gmailAddress && appPassword) {
      const created = res.data?.mailbox as { address?: string } | undefined;
      let resolvedAddress = created?.address?.trim().toLowerCase();
      if (!resolvedAddress) {
        const domList = await listMailflareDomains(config);
        const dom = domList.data?.domains.find((d) => d.id === body.domainId);
        if (dom?.hostname) {
          resolvedAddress = `${localPart}@${dom.hostname.toLowerCase()}`;
        }
      }
      if (resolvedAddress) {
        await mutateDb((draft) => {
          if (!draft.mailboxSmtp) draft.mailboxSmtp = {};
          draft.mailboxSmtp[resolvedAddress] = {
            gmailAddress,
            appPassword,
            ...(body.displayName?.trim()
              ? { senderName: body.displayName.trim() }
              : {}),
            updatedAt: new Date().toISOString(),
          };
        });
      }
    }

    return NextResponse.json(res.data ?? { ok: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
