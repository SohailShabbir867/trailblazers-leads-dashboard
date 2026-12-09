import crypto from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * Valid 43-byte 1x1 transparent GIF returned by the open tracking pixel endpoint.
 */
export const TRANSPARENT_GIF_1X1 = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

/**
 * Minimum seconds after SMTP send before counting an open hit.
 * Filters immediate security-gateway / anti-spam link scanners (Defender, Proofpoint, Barracuda, Mimecast)
 * that pre-fetch images within seconds of receiving the message.
 */
export const OPEN_GRACE_WINDOW_SECONDS = 10;

const KNOWN_BOT_UA_PATTERNS = [
  /barracuda/i,
  /proofpoint/i,
  /mimecast/i,
  /safelinks/i,
  /microsoft.*defender/i,
  /googlebot/i,
  /bingbot/i,
  /slackbot/i,
  /discordbot/i,
  /whatsapp/i,
  /facebookexternalhit/i,
  /twitterbot/i,
  /linkedinbot/i,
  /headlesschrome/i,
  /python-requests/i,
  /python-urllib/i,
  /go-http-client/i,
  /axios\//i,
  /postmanruntime/i,
  /\b(crawler|spider|scanner|antivirus)\b/i,
];

export function createTrackingId(): string {
  return `trk_${crypto.randomBytes(10).toString("hex")}`;
}

export function resolveTrackingOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes("localhost") && !configured.includes("127.0.0.1")) {
    return configured.replace(/\/+$/, "");
  }

  const forwardedHost = request.headers.get("x-forwarded-host")?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.trim() || "https";
  if (
    forwardedHost &&
    !forwardedHost.includes("0.0.0.0") &&
    !forwardedHost.includes("127.0.0.1") &&
    !forwardedHost.includes("localhost")
  ) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }

  return "https://leads.devsohail.tech";
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generates minimal, plain-text-styled HTML with a single 1x1 transparent GIF pixel.
 * Avoids heavy marketing tables/templates so cold outreach retains high inbox placement.
 */
export function buildTrackedEmailHtml(
  plainText: string,
  trackingId: string,
  publicOrigin: string
): string {
  const safeOrigin = publicOrigin.replace(/\/+$/, "");
  const pixelUrl = `${safeOrigin}/api/track/open/${encodeURIComponent(trackingId)}.gif`;

  const paragraphs = plainText
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => {
      const lines = escapeHtml(block).replace(/\n/g, "<br/>");
      return `<p style="margin:0 0 12px 0;line-height:1.55;">${lines}</p>`;
    })
    .join("");

  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;color:#111827;">${paragraphs}<img src="${pixelUrl}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;margin:0;padding:0;opacity:0;" /></div>`;
}

export function classifyOpenHit(params: {
  userAgent: string;
  sentAtIso?: string;
  hasSessionCookie: boolean;
  now?: Date;
}): {
  shouldCount: boolean;
  viaProxy: boolean;
  reason: string;
} {
  if (params.hasSessionCookie) {
    return { shouldCount: false, viaProxy: false, reason: "self_session" };
  }

  const ua = (params.userAgent || "").trim();
  const isGoogleImageProxy = /GoogleImageProxy/i.test(ua);

  if (!isGoogleImageProxy && KNOWN_BOT_UA_PATTERNS.some((re) => re.test(ua))) {
    return { shouldCount: false, viaProxy: false, reason: "bot_or_scanner" };
  }

  // Filter automated security pre-fetches occurring immediately after SMTP handoff
  if (params.sentAtIso) {
    const sentMs = new Date(params.sentAtIso).getTime();
    const nowMs = (params.now ?? new Date()).getTime();
    if (
      !Number.isNaN(sentMs) &&
      nowMs - sentMs < OPEN_GRACE_WINDOW_SECONDS * 1000
    ) {
      return { shouldCount: false, viaProxy: false, reason: "grace_window" };
    }
  }

  // Apple Mail Privacy Protection (MPP) uses a bare "Mozilla/5.0" UA without OS/engine details
  const isAppleMppProxy = /^Mozilla\/5\.0$/i.test(ua);
  if (isAppleMppProxy) {
    return { shouldCount: true, viaProxy: true, reason: "apple_mpp_proxy" };
  }

  return {
    shouldCount: true,
    viaProxy: false,
    reason: isGoogleImageProxy ? "gmail_image_proxy" : "direct_client",
  };
}
