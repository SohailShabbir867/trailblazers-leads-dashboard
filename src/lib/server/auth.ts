import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { InboxThread, NavSectionId, UserRole, WorkspaceUser } from "@/types";
import { canUserAccessSection } from "@/config/users";
import { listMailflareMailboxes, resolveMailflareConfig } from "./mailflare";
import { sendEmailWithFallback } from "./smtp";
import type { LeadDeskDb } from "./store";

export const SESSION_COOKIE_NAME = "leaddesk_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const INVITE_TTL_MS = 1000 * 60 * 60 * 48; // 48 hours

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;
  const seed =
    process.env.DATABASE_URL?.trim() ||
    process.env.MAILFLARE_ADMIN_API_KEY?.trim() ||
    "leaddesk-internal-session-secret";
  return crypto.createHash("sha256").update(seed).digest("hex");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const originalBuf = Buffer.from(originalHex, "hex");
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  } catch {
    return false;
  }
}

export function hashInviteToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function createInviteToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: string;
} {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashInviteToken(rawToken),
    expiresAt: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
  };
}

interface SessionPayload {
  uid: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function createSessionToken(user: WorkspaceUser): string {
  const payload: SessionPayload = {
    uid: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token?: string | null
): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(encoded)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (
      !decoded?.uid ||
      typeof decoded.exp !== "number" ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function shouldUseSecureCookie(request?: NextRequest): boolean {
  if (request) {
    const proto = request.headers.get("x-forwarded-proto") || request.nextUrl.protocol;
    return proto.includes("https");
  }
  return process.env.COOKIE_SECURE === "true";
}

export function resolvePublicOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const forwardedHost = request.headers.get("x-forwarded-host")?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.trim() || "https";
  if (forwardedHost && !forwardedHost.includes("0.0.0.0")) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }
  const origin = request.nextUrl.origin;
  if (origin && !origin.includes("0.0.0.0")) {
    return origin.replace(/\/+$/, "");
  }
  return (configured || "https://leads.devsohail.tech").replace(/\/+$/, "");
}

export function attachSessionCookie(
  response: NextResponse,
  user: WorkspaceUser,
  request?: NextRequest
) {
  const token = createSessionToken(user);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request?: NextRequest
) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: 0,
  });
}

export function toPublicUser(user: WorkspaceUser): WorkspaceUser {
  const rest = { ...user };
  delete rest.passwordHash;
  delete rest.inviteTokenHash;
  return {
    ...rest,
    hasPassword: Boolean(user.passwordHash),
  };
}

export function hasAnyPasswordConfigured(db: LeadDeskDb): boolean {
  return db.users.some((u) => Boolean(u.passwordHash));
}

export async function getAuthenticatedUser(
  db: LeadDeskDb,
  request?: NextRequest
): Promise<{
  user: WorkspaceUser | null;
  needsBootstrap: boolean;
}> {
  const needsBootstrap = !hasAnyPasswordConfigured(db);
  let rawCookie: string | undefined;

  if (request) {
    rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    try {
      const store = await cookies();
      rawCookie = store.get(SESSION_COOKIE_NAME)?.value;
    } catch {
      rawCookie = undefined;
    }
  }

  const payload = verifySessionToken(rawCookie);
  if (!payload) {
    return { user: null, needsBootstrap };
  }

  const matched = db.users.find(
    (u) => u.id === payload.uid && u.status === "Active"
  );
  if (!matched) {
    return { user: null, needsBootstrap };
  }

  return { user: matched, needsBootstrap };
}

export async function requireWorkspaceSession(
  db: LeadDeskDb,
  request: NextRequest,
  options?: { adminOnly?: boolean }
): Promise<
  | { ok: true; user: WorkspaceUser }
  | { ok: false; status: 401 | 403; error: string }
> {
  const { user, needsBootstrap } = await getAuthenticatedUser(db, request);
  if (!needsBootstrap && !user) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  const effectiveUser =
    user ??
    db.users.find((u) => u.id === db.activeUserId) ??
    db.users[0];
  if (!effectiveUser) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  if (options?.adminOnly && effectiveUser.role !== "Admin") {
    return {
      ok: false,
      status: 403,
      error: "Admin role is required for this action.",
    };
  }
  return { ok: true, user: effectiveUser };
}

export function filterThreadsForUser(
  threads: InboxThread[],
  user: WorkspaceUser | null
): InboxThread[] {
  if (!user) return threads;
  if (user.role === "Admin") {
    if (!user.allowedCampaigns || user.allowedCampaigns.length === 0) {
      return threads;
    }
  }
  if (!Array.isArray(user.allowedCampaigns) || user.allowedCampaigns.length === 0) {
    return threads;
  }
  const allowedSet = new Set(user.allowedCampaigns.map((c) => c.toLowerCase()));
  return threads.filter((t) => allowedSet.has(t.campaign.toLowerCase()));
}

export function userCanAccessSection(
  user: WorkspaceUser | null,
  section: NavSectionId
): boolean {
  if (!user) return false;
  return canUserAccessSection(user, section);
}

export async function sendUserInviteEmail(
  db: LeadDeskDb,
  params: {
    user: WorkspaceUser;
    inviteUrl: string;
    inviterName: string;
    fromMailbox?: string;
  }
): Promise<{ sent: boolean; fromMailbox: string; error?: string }> {
  const config = resolveMailflareConfig(db.mailflareIntegration);
  let fromMailbox = params.fromMailbox?.trim().toLowerCase() || "";

  if (!fromMailbox && config.adminApiKey) {
    const mf = await listMailflareMailboxes(config);
    const active = mf.mailboxes.find((m) => !m.disabled);
    fromMailbox = active?.address || "";
  }
  if (!fromMailbox) {
    fromMailbox = "contact@devsohail.tech";
  }

  const campaignsText =
    params.user.allowedCampaigns && params.user.allowedCampaigns.length > 0
      ? params.user.allowedCampaigns.join(", ")
      : "All Workspace Campaigns";
  const pagesText =
    params.user.allowedSections && params.user.allowedSections.length > 0
      ? params.user.allowedSections.join(", ")
      : `${params.user.role} default sections`;

  const subject = `You're invited to Lead Desk CRM (${params.user.role})`;
  const text = [
    `Hi ${params.user.name},`,
    "",
    `${params.inviterName} invited you to join Lead Desk CRM as ${params.user.role}.`,
    "",
    `Assigned Campaigns: ${campaignsText}`,
    `Allowed Pages: ${pagesText}`,
    "",
    "Click the secure link below to set your password and activate your account (valid for 48 hours):",
    params.inviteUrl,
    "",
    "If you were not expecting this invitation, you can ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#070c0b; color:#eef2f0; padding:32px; border-radius:12px;">
      <div style="max-width:520px; margin:0 auto; background:#0f1716; border:1px solid #243831; border-radius:14px; padding:28px;">
        <div style="display:inline-block; background:#18291d; color:#bcff01; border:1px solid #355a41; border-radius:999px; padding:4px 12px; font-size:12px; font-weight:600;">
          Lead Desk Workspace Invite
        </div>
        <h1 style="font-size:20px; margin:16px 0 8px; color:#ffffff;">Hi ${params.user.name},</h1>
        <p style="font-size:14px; line-height:1.6; color:#b8c7c0; margin:0 0 18px;">
          <strong style="color:#ffffff;">${params.inviterName}</strong> invited you to Lead Desk as <strong style="color:#bcff01;">${params.user.role}</strong>.
        </p>
        <div style="background:#0a100f; border:1px solid #1e2d28; border-radius:10px; padding:14px; font-size:13px; margin-bottom:20px;">
          <div style="margin-bottom:6px;"><span style="color:#85978f;">Campaigns:</span> <strong style="color:#eef2f0;">${campaignsText}</strong></div>
          <div><span style="color:#85978f;">Pages:</span> <span style="color:#7dd3fc;">${pagesText}</span></div>
        </div>
        <a href="${params.inviteUrl}" style="display:inline-block; background:#bcff01; color:#050908; text-decoration:none; font-weight:700; font-size:14px; padding:12px 22px; border-radius:10px;">
          Accept Invite &amp; Set Password
        </a>
        <p style="font-size:12px; color:#85978f; margin:18px 0 0; word-break:break-all;">
          Or open this link directly (valid 48h):<br/>
          <span style="color:#9bd9b2;">${params.inviteUrl}</span>
        </p>
      </div>
    </div>
  `;

  const result = await sendEmailWithFallback(db, {
    from: fromMailbox,
    to: params.user.email,
    subject,
    text,
    html,
    allowAnyConfiguredMailbox: true,
  });

  return {
    sent: result.sent,
    fromMailbox,
    error: result.error,
  };
}
