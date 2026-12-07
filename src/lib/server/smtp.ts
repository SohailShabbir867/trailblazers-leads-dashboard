import nodemailer from "nodemailer";
import type { MailboxSmtpPublic } from "@/types";
import { resolveMailflareConfig, sendEmailViaMailflare } from "./mailflare";
import type { LeadDeskDb, MailboxSmtpCredential } from "./store";

export function normalizeAppPassword(raw: string): string {
  return raw.replace(/\s+/g, "").trim();
}

export function toPublicMailboxSmtpMap(
  map?: Record<string, MailboxSmtpCredential>
): Record<string, MailboxSmtpPublic> {
  const out: Record<string, MailboxSmtpPublic> = {};
  if (!map) return out;
  for (const [addr, cred] of Object.entries(map)) {
    if (!cred?.gmailAddress || !cred?.appPassword) continue;
    const key = addr.toLowerCase();
    out[key] = {
      address: key,
      configured: true,
      gmailAddress: cred.gmailAddress,
      senderName: cred.senderName,
      updatedAt: cred.updatedAt,
    };
  }
  return out;
}

function createGmailTransport(gmailAddress: string, appPassword: string) {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
      user: gmailAddress.trim().toLowerCase(),
      pass: normalizeAppPassword(appPassword),
    },
    tls: {
      minVersion: "TLSv1.2",
    },
  });
}

export async function verifyGmailSmtp(
  gmailAddress: string,
  appPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const user = gmailAddress.trim().toLowerCase();
  const pass = normalizeAppPassword(appPassword);
  if (!user || !user.includes("@")) {
    return { ok: false, error: "Enter a valid Gmail address." };
  }
  if (pass.length < 12) {
    return {
      ok: false,
      error: "Google App Passwords must be 16 characters (spaces ignored).",
    };
  }

  try {
    const transporter = createGmailTransport(user, pass);
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Unable to connect to smtp.gmail.com";
    return { ok: false, error: msg };
  }
}

export async function sendEmailWithFallback(
  db: LeadDeskDb,
  payload: {
    from: string;
    fromName?: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
    inReplyTo?: string;
    allowAnyConfiguredMailbox?: boolean;
  }
): Promise<{
  sent: boolean;
  mode: "gmail_smtp" | "mailflare" | "failed";
  reason?: "not_configured" | "smtp_error";
  messageId?: string;
  error?: string;
}> {
  const fromKey = payload.from.trim().toLowerCase();
  let cred = db.mailboxSmtp?.[fromKey];
  let effectiveFrom = fromKey;

  if (!cred && payload.allowAnyConfiguredMailbox && db.mailboxSmtp) {
    const firstEntry = Object.entries(db.mailboxSmtp).find(
      ([, v]) => Boolean(v?.gmailAddress && v?.appPassword)
    );
    if (firstEntry) {
      effectiveFrom = firstEntry[0];
      cred = firstEntry[1];
    }
  }

  if (cred?.gmailAddress && cred?.appPassword) {
    try {
      const transporter = createGmailTransport(
        cred.gmailAddress,
        cred.appPassword
      );
      const display = payload.fromName?.trim() || cred.senderName?.trim();
      const formattedFrom = display
        ? `"${display.replace(/"/g, "")}" <${effectiveFrom}>`
        : effectiveFrom;

      const info = await transporter.sendMail({
        from: formattedFrom,
        replyTo: effectiveFrom,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        ...(payload.html ? { html: payload.html } : {}),
        ...(payload.inReplyTo ? { inReplyTo: payload.inReplyTo } : {}),
      });

      return {
        sent: true,
        mode: "gmail_smtp",
        messageId: info.messageId,
      };
    } catch (err) {
      return {
        sent: false,
        mode: "failed",
        reason: "smtp_error",
        error:
          err instanceof Error
            ? err.message
            : "Gmail SMTP delivery failed for this mailbox.",
      };
    }
  }

  const mfConfig = resolveMailflareConfig(db.mailflareIntegration);
  if (mfConfig.personalApiKey) {
    const mfResult = await sendEmailViaMailflare(mfConfig, {
      from: effectiveFrom,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
      inReplyTo: payload.inReplyTo,
    });
    return mfResult.sent
      ? mfResult
      : { ...mfResult, reason: "smtp_error" };
  }

  return {
    sent: false,
    mode: "failed",
    reason: "not_configured",
    error: `No Google App Password configured for ${fromKey}. Add it under Mailboxes → App Password.`,
  };
}
