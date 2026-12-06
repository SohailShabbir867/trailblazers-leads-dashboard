import { NextRequest, NextResponse } from "next/server";
import { aggregateUsers, mutateDb } from "@/lib/server/store";
import type { UserAccountStatus, UserRole } from "@/types";

const AVATAR_TONES: Record<UserRole, string> = {
  Admin: "bg-[#1a3326] text-[#bcff01] border-[#bcff01]/40",
  Manager: "bg-[#1a243b] text-[#7dd3fc] border-[#38bdf8]/40",
  SDR: "bg-[#2e2414] text-[#fbbf24] border-amber-400/35",
};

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
      setActive?: boolean;
    };

    const result = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return { error: "User not found", statusCode: 404 as const };

      if (body.setActive) {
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

      return { ok: true as const, user: target, ...aggregateUsers(db) };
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
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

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
