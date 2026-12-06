import { NextRequest, NextResponse } from "next/server";
import {
  deleteMailflareMailbox,
  resolveMailflareConfig,
  updateMailflareMailbox,
} from "@/lib/server/mailflare";
import { readDb, resolveActiveUser } from "@/lib/server/store";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ mailboxId: string }> }
) {
  try {
    const db = await readDb();
    if (resolveActiveUser(db).role !== "Admin") {
      return NextResponse.json(
        { error: "Admin role required" },
        { status: 403 }
      );
    }

    const { mailboxId } = await params;
    const body = (await request.json()) as {
      displayName?: string;
      disabled?: boolean;
    };

    const config = resolveMailflareConfig(db.mailflareIntegration);
    const res = await updateMailflareMailbox(config, mailboxId, body);
    if (!res.ok) {
      return NextResponse.json(
        { error: res.error ?? "Failed to update mailbox" },
        { status: res.status || 400 }
      );
    }

    return NextResponse.json(res.data ?? { ok: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ mailboxId: string }> }
) {
  const db = await readDb();
  if (resolveActiveUser(db).role !== "Admin") {
    return NextResponse.json(
      { error: "Admin role required" },
      { status: 403 }
    );
  }

  const { mailboxId } = await params;
  const config = resolveMailflareConfig(db.mailflareIntegration);
  const res = await deleteMailflareMailbox(config, mailboxId);
  if (!res.ok) {
    return NextResponse.json(
      { error: res.error ?? "Failed to remove mailbox" },
      { status: res.status || 400 }
    );
  }

  return NextResponse.json(res.data ?? { ok: true });
}
