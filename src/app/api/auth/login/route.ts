import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  hasAnyPasswordConfigured,
  hashPassword,
  toPublicUser,
  verifyPassword,
} from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      setupAdminPassword?: boolean;
    };

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Password is required." },
        { status: 400 }
      );
    }

    const snapshot = await readDb();
    const needsBootstrap = !hasAnyPasswordConfigured(snapshot);

    if (needsBootstrap && body.setupAdminPassword) {
      if (password.length < 8) {
        return NextResponse.json(
          { error: "Admin password must be at least 8 characters long." },
          { status: 400 }
        );
      }

      const result = await mutateDb((db) => {
        if (hasAnyPasswordConfigured(db)) {
          return { error: "Workspace is already initialized.", status: 409 as const };
        }
        const admin =
          db.users.find((u) => u.email.toLowerCase() === email && u.role === "Admin") ??
          db.users.find((u) => u.role === "Admin");
        if (!admin) {
          return { error: "No Admin account found.", status: 404 as const };
        }
        admin.email = email;
        admin.passwordHash = hashPassword(password);
        admin.status = "Active";
        db.activeUserId = admin.id;
        return { user: admin, status: 200 as const };
      });

      if ("error" in result) {
        return NextResponse.json(
          { error: result.error },
          { status: result.status }
        );
      }

      const res = NextResponse.json({
        user: toPublicUser(result.user),
        bootstrapped: true,
      });
      attachSessionCookie(res, result.user, request);
      return res;
    }

    const user = snapshot.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }
    if (user.status === "Invited") {
      return NextResponse.json(
        {
          error:
            "Account pending activation. Open your invite email link to set a password first.",
        },
        { status: 403 }
      );
    }
    if (user.status === "Suspended") {
      return NextResponse.json(
        { error: "This account is suspended. Contact your Admin." },
        { status: 403 }
      );
    }
    if (!user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await mutateDb((db) => {
      db.activeUserId = user.id;
    });

    const res = NextResponse.json({ user: toPublicUser(user) });
    attachSessionCookie(res, user, request);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid login payload." },
      { status: 400 }
    );
  }
}
