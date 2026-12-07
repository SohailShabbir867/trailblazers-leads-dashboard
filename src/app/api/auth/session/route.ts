import { connection, NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, toPublicUser } from "@/lib/server/auth";
import { readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  await connection();
  const db = await readDb();
  const { user, needsBootstrap } = await getAuthenticatedUser(db, request);
  const firstAdmin = db.users.find((u) => u.role === "Admin") ?? db.users[0];

  return NextResponse.json({
    authenticated: Boolean(user),
    user: user ? toPublicUser(user) : null,
    needsBootstrap,
    bootstrapEmail: needsBootstrap ? firstAdmin?.email ?? null : null,
    bootstrapName: needsBootstrap ? firstAdmin?.name ?? null : null,
  });
}
