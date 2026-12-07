import { NextRequest, NextResponse } from "next/server";
import { ASSIGNABLE_PAGE_OPTIONS } from "@/config/users";
import {
  createInviteToken,
  getAuthenticatedUser,
  resolvePublicOrigin,
  sendUserInviteEmail,
  toPublicUser,
} from "@/lib/server/auth";
import { aggregateUsers, mutateDb, readDb } from "@/lib/server/store";
import type { NavSectionId, UserAccountStatus, UserRole } from "@/types";

const AVATAR_TONES: Record<UserRole, string> = {
  Admin: "bg-[#1a3326] text-[#bcff01] border-[#bcff01]/40",
  Manager: "bg-[#1a243b] text-[#7dd3fc] border-[#38bdf8]/40",
  SDR: "bg-[#2e2414] text-[#fbbf24] border-amber-400/35",
};

const VALID_SECTION_IDS = new Set<NavSectionId>(
  ASSIGNABLE_PAGE_OPTIONS.map((p) => p.id)
);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const body = (await request.json()) as {
      role?: UserRole;
      status?: UserAccountStatus;
      title?: string;
      assignedMailboxes?: string[];
      allowedCampaigns?: string[];
      allowedSections?: NavSectionId[];
      resendInvite?: boolean;
      fromMailbox?: string;
      setActive?: boolean;
    };

    const preRead = await readDb();
    const { user: actor, needsBootstrap } = await getAuthenticatedUser(
      preRead,
      request
    );
    if (!needsBootstrap && (!actor || actor.role !== "Admin")) {
      return NextResponse.json(
        { error: "Only workspace Admins can modify users and permissions." },
        { status: 403 }
      );
    }

    if (body.resendInvite) {
      const invite = createInviteToken();
      const origin = resolvePublicOrigin(request);
      const inviteUrl = `${origin}/accept-invite?token=${invite.rawToken}`;

      const prep = await mutateDb((db) => {
        const target = db.users.find((u) => u.id === userId);
        if (!target) {
          return { error: "User not found", statusCode: 404 as const };
        }
        target.inviteTokenHash = invite.tokenHash;
        target.inviteExpiresAt = invite.expiresAt;
        if (target.status !== "Active" || !target.passwordHash) {
          target.status = "Invited";
        }
        return { ok: true as const, target, dbSnapshot: db };
      });

      if ("error" in prep) {
        return NextResponse.json(
          { error: prep.error },
          { status: prep.statusCode }
        );
      }

      const emailDelivery = await sendUserInviteEmail(prep.dbSnapshot, {
        user: prep.target,
        inviteUrl,
        inviterName: actor?.name || "Sohail Shabbir",
        fromMailbox: body.fromMailbox,
      });

      const finalAgg = await mutateDb((db) => {
        const target = db.users.find((u) => u.id === userId);
        if (target) {
          target.inviteSentViaMailflare = emailDelivery.sent;
          target.lastInviteError = emailDelivery.sent
            ? undefined
            : emailDelivery.error;
        }
        return {
          ...aggregateUsers(db),
          user: target ? toPublicUser(target) : undefined,
        };
      });

      return NextResponse.json({
        ...finalAgg,
        inviteUrl,
        emailDelivery,
      });
    }

    const result = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return { error: "User not found", statusCode: 404 as const };

      if (body.setActive && needsBootstrap) {
        db.activeUserId = target.id;
        return { ok: true as const, ...aggregateUsers(db) };
      }

      if (body.role && body.role !== target.role && target.role === "Admin") {
        const otherActiveAdmins = db.users.filter(
          (u) => u.id !== target.id && u.role === "Admin" && u.status === "Active"
        );
        if (otherActiveAdmins.length === 0) {
          return {
            error: "At least one active Admin must remain in the workspace",
            statusCode: 400 as const,
          };
        }
      }

      if (body.role) {
        target.role = body.role;
        target.avatarTone = AVATAR_TONES[body.role];
      }
      if (body.status) target.status = body.status;
      if (body.title?.trim()) target.title = body.title.trim();
      if (Array.isArray(body.assignedMailboxes)) {
        target.assignedMailboxes = body.assignedMailboxes;
      }
      if (Array.isArray(body.allowedCampaigns)) {
        target.allowedCampaigns = Array.from(
          new Set(body.allowedCampaigns.map((c) => c.trim()).filter(Boolean))
        );
      }
      if (Array.isArray(body.allowedSections)) {
        target.allowedSections = Array.from(
          new Set(body.allowedSections.filter((s) => VALID_SECTION_IDS.has(s)))
        );
      }

      return {
        ok: true as const,
        user: toPublicUser(target),
        ...aggregateUsers(db),
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  const preRead = await readDb();
  const { user: actor, needsBootstrap } = await getAuthenticatedUser(
    preRead,
    request
  );
  if (!needsBootstrap && (!actor || actor.role !== "Admin")) {
    return NextResponse.json(
      { error: "Only workspace Admins can delete users." },
      { status: 403 }
    );
  }

  const result = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === userId);
    if (!target) return { error: "User not found", statusCode: 404 as const };

    if (target.role === "Admin") {
      const otherAdmins = db.users.filter(
        (u) => u.id !== target.id && u.role === "Admin" && u.status === "Active"
      );
      if (otherAdmins.length === 0) {
        return {
          error: "Cannot delete the last active Admin user",
          statusCode: 400 as const,
        };
      }
    }

    db.users = db.users.filter((u) => u.id !== userId);
    const fallbackOwner =
      db.users.find((u) => u.role === "Admin") ?? db.users[0];
    if (db.activeUserId === userId && fallbackOwner) {
      db.activeUserId = fallbackOwner.id;
    }
    if (fallbackOwner) {
      for (const task of db.teamTasks) {
        if (task.assigneeId === userId) {
          task.assigneeId = fallbackOwner.id;
        }
      }
    }

    return { ok: true as const, ...aggregateUsers(db) };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(result);
}
