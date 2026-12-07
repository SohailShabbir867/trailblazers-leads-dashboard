import { connection, NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  hashInviteToken,
  hashPassword,
  toPublicUser,
} from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  await connection();
  const rawToken = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!rawToken) {
    return NextResponse.json(
      { valid: false, error: "Invite token is missing." },
      { status: 400 }
    );
  }

  const tokenHash = hashInviteToken(rawToken);
  const db = await readDb();
  const target = db.users.find((u) => u.inviteTokenHash === tokenHash);

  if (!target) {
    return NextResponse.json(
      {
        valid: false,
        error: "This invitation link is invalid or has already been used.",
      },
      { status: 404 }
    );
  }

  if (
    target.inviteExpiresAt &&
    new Date(target.inviteExpiresAt).getTime() < Date.now()
  ) {
    return NextResponse.json(
      {
        valid: false,
        error: "This invitation link has expired. Ask your Admin to resend it.",
      },
      { status: 410 }
    );
  }

  return NextResponse.json({
    valid: true,
    user: toPublicUser(target),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      token?: string;
      password?: string;
      name?: string;
    };

    const rawToken = body.token?.trim() ?? "";
    const password = body.password ?? "";
    const trimmedName = body.name?.trim();

    if (!rawToken) {
      return NextResponse.json(
        { error: "Invite token is required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const tokenHash = hashInviteToken(rawToken);

    const result = await mutateDb((db) => {
      const target = db.users.find((u) => u.inviteTokenHash === tokenHash);
      if (!target) {
        return {
          error: "Invitation link is invalid or already activated.",
          status: 404 as const,
        };
      }
      if (
        target.inviteExpiresAt &&
        new Date(target.inviteExpiresAt).getTime() < Date.now()
      ) {
        return {
          error: "Invitation link has expired. Request a fresh invite from Admin.",
          status: 410 as const,
        };
      }

      if (trimmedName) {
        target.name = trimmedName;
      }
      target.passwordHash = hashPassword(password);
      target.status = "Active";
      delete target.inviteTokenHash;
      delete target.inviteExpiresAt;
      delete target.lastInviteError;
      db.activeUserId = target.id;

      return { user: target, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const res = NextResponse.json({
      user: toPublicUser(result.user),
      activated: true,
    });
    attachSessionCookie(res, result.user, request);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid activation payload." },
      { status: 400 }
    );
  }
}
