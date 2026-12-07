import { connection, NextRequest, NextResponse } from "next/server";
import { ASSIGNABLE_PAGE_OPTIONS, ROLE_DEFINITIONS } from "@/config/users";
import {
  createInviteToken,
  getAuthenticatedUser,
  resolvePublicOrigin,
  sendUserInviteEmail,
  toPublicUser,
} from "@/lib/server/auth";
import { aggregateUsers, mutateDb, readDb } from "@/lib/server/store";
import type {
  NavSectionId,
  UserAccountStatus,
  UserRole,
  WorkspaceUser,
} from "@/types";

const AVATAR_TONES: Record<UserRole, string> = {
  Admin: "bg-[#1a3326] text-[#bcff01] border-[#bcff01]/40",
  Manager: "bg-[#1a243b] text-[#7dd3fc] border-[#38bdf8]/40",
  SDR: "bg-[#2e2414] text-[#fbbf24] border-amber-400/35",
};

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const VALID_SECTION_IDS = new Set<NavSectionId>(
  ASSIGNABLE_PAGE_OPTIONS.map((p) => p.id)
);

export async function GET(request: NextRequest) {
  await connection();
  const db = await readDb();
  const { user, needsBootstrap } = await getAuthenticatedUser(db, request);
  if (!needsBootstrap && !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(aggregateUsers(db));
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      role?: UserRole;
      status?: UserAccountStatus;
      title?: string;
      assignedMailboxes?: string[];
      allowedCampaigns?: string[];
      allowedSections?: NavSectionId[];
      fromMailbox?: string;
      sendInvite?: boolean;
    };

    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const role: UserRole =
      body.role === "Admin" || body.role === "Manager" || body.role === "SDR"
        ? body.role
        : "SDR";

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Valid name and work email address are required." },
        { status: 400 }
      );
    }

    const preRead = await readDb();
    const { user: actor, needsBootstrap } = await getAuthenticatedUser(
      preRead,
      request
    );
    if (!needsBootstrap && (!actor || actor.role !== "Admin")) {
      return NextResponse.json(
        { error: "Only workspace Admins can create or invite users." },
        { status: 403 }
      );
    }

    const sendInvite = body.sendInvite !== false;
    const status: UserAccountStatus = sendInvite
      ? "Invited"
      : body.status === "Active" ||
          body.status === "Invited" ||
          body.status === "Suspended"
        ? body.status
        : "Invited";

    const cleanSections = Array.isArray(body.allowedSections)
      ? Array.from(
          new Set(body.allowedSections.filter((s) => VALID_SECTION_IDS.has(s)))
        )
      : [...ROLE_DEFINITIONS[role].allowedSections];

    const cleanCampaigns = Array.isArray(body.allowedCampaigns)
      ? Array.from(
          new Set(
            body.allowedCampaigns.map((c) => c.trim()).filter(Boolean)
          )
        )
      : [];

    const invite = createInviteToken();
    const origin = resolvePublicOrigin(request);
    const inviteUrl = `${origin}/accept-invite?token=${invite.rawToken}`;

    const createRes = await mutateDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return { duplicate: true as const };
      }

      const newUser: WorkspaceUser = {
        id: `usr-${Date.now()}`,
        name,
        initials: makeInitials(name),
        avatarTone: AVATAR_TONES[role],
        email,
        role,
        status,
        title:
          body.title?.trim() ||
          (role === "Admin"
            ? "Workspace Administrator"
            : role === "Manager"
              ? "Team & Task Manager"
              : "Outbound SDR"),
        assignedMailboxes:
          Array.isArray(body.assignedMailboxes) &&
          body.assignedMailboxes.length > 0
            ? body.assignedMailboxes
            : ["contact@devsohail.tech"],
        allowedCampaigns: cleanCampaigns,
        allowedSections:
          cleanSections.length > 0
            ? cleanSections
            : [...ROLE_DEFINITIONS[role].allowedSections],
        inviteTokenHash: invite.tokenHash,
        inviteExpiresAt: invite.expiresAt,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      db.users.push(newUser);
      return {
        duplicate: false as const,
        user: newUser,
        dbSnapshot: db,
      };
    });

    if (createRes.duplicate) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    let emailDelivery: { sent: boolean; fromMailbox?: string; error?: string } = {
      sent: false,
    };

    if (sendInvite) {
      emailDelivery = await sendUserInviteEmail(createRes.dbSnapshot, {
        user: createRes.user,
        inviteUrl,
        inviterName: actor?.name || "Sohail Shabbir",
        fromMailbox: body.fromMailbox,
      });

      const finalAgg = await mutateDb((db) => {
        const u = db.users.find((x) => x.id === createRes.user.id);
        if (u) {
          u.inviteSentViaMailflare = emailDelivery.sent;
          u.lastInviteError = emailDelivery.sent
            ? undefined
            : emailDelivery.error;
        }
        return aggregateUsers(db);
      });

      return NextResponse.json(
        {
          ...finalAgg,
          user: toPublicUser({
            ...createRes.user,
            inviteSentViaMailflare: emailDelivery.sent,
            lastInviteError: emailDelivery.sent
              ? undefined
              : emailDelivery.error,
          }),
          inviteUrl,
          emailDelivery,
        },
        { status: 201 }
      );
    }

    const agg = aggregateUsers(createRes.dbSnapshot);
    return NextResponse.json(
      {
        ...agg,
        user: toPublicUser(createRes.user),
        inviteUrl,
        emailDelivery,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
