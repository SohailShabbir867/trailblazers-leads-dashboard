import { connection, NextResponse } from "next/server";
import {
  listMailflareDomains,
  resolveMailflareConfig,
} from "@/lib/server/mailflare";
import { checkDatabaseHealth, readDb } from "@/lib/server/store";

export async function GET() {
  await connection();
  const [dbHealth, db] = await Promise.all([checkDatabaseHealth(), readDb()]);
  const mailflareConfig = resolveMailflareConfig(db.mailflareIntegration);
  const mfCheck = mailflareConfig.adminApiKey
    ? await listMailflareDomains(mailflareConfig)
    : { ok: false, status: 401 };
  const gmailSmtpCount = Object.values(db.mailboxSmtp ?? {}).filter(
    (c) => Boolean(c?.gmailAddress && c?.appPassword)
  ).length;

  return NextResponse.json({
    status: dbHealth.ok ? "operational" : "degraded",
    updatedAt: db.updatedAt,
    database: dbHealth,
    mailflare: {
      baseUrl: mailflareConfig.baseUrl,
      connected: mfCheck.ok,
      hasPersonalSendKey: Boolean(mailflareConfig.personalApiKey),
      hasWebhookSecret: Boolean(mailflareConfig.webhookSecret),
      gmailSmtpCount,
      hasGmailSmtp: gmailSmtpCount > 0,
    },
    nodes: [
      { name: "VPS Docker Runtime", status: "Online" },
      {
        name:
          dbHealth.backend === "postgresql"
            ? "PostgreSQL (Docker)"
            : "Local JSON Store",
        status: dbHealth.ok ? "Healthy" : "Error",
      },
      {
        name: "Mailflare Mail Server",
        status: mfCheck.ok ? "Connected" : "Needs Key",
      },
      { name: "Cloudflare Tunnel", status: "Active" },
    ],
  });
}
