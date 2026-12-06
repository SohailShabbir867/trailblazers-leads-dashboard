import { connection, NextRequest, NextResponse } from "next/server";
import { aggregateUsers, mutateDb, readDb } from "@/lib/server/store";
import type { UserAccountStatus, UserRole, WorkspaceUser } from "@/types";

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

export async function GET() {
  await connection();
  const db = await readDb();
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
    };

    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const role: UserRole =
      body.role === "Admin" || body.role === "Manager" || body.role === "SDR"
        ? body.role
        : "SDR";
    const status: UserAccountStatus =
      body.status === "Active" ||
      body.status === "Invited" ||
      body.status === "Suspended"
        ? body.status
        : "Active";

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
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
            : ["sales@devsohail.tech"],
        createdAt: new Date().toISOString().slice(0, 10),
      };

      db.users.push(newUser);
      return { duplicate: false as const, user: newUser, ...aggregateUsers(db) };
    });

    if (result.duplicate) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
