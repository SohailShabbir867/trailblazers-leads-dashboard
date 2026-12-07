import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/server/auth";
import {
  normalizeAppPassword,
  toPublicMailboxSmtpMap,
  verifyGmailSmtp,
} from "@/lib/server/smtp";
import { mutateDb, readDb } from "@/lib/server/store";

export async function PUT(request: NextRequest) {
  try {
    const db = await readDb();
    const session = await requireWorkspaceSession(db, request, {
      adminOnly: true,
    });
    if (!session.ok) {
      return NextResponse.json(
        { error: session.error },
        { status: session.status }
      );
    }

    const body = (await request.json()) as {
      address?: string;
      gmailAddress?: string;
      appPassword?: string;
      senderName?: string;
      verify?: boolean;
    };

    const address = body.address?.trim().toLowerCase();
    const gmailAddress = body.gmailAddress?.trim().toLowerCase();
    const senderName = body.senderName?.trim();

    if (!address || !address.includes("@")) {
      return NextResponse.json(
        { error: "Valid custom mailbox address is required" },
        { status: 400 }
      );
    }
    if (!gmailAddress || !gmailAddress.includes("@")) {
      return NextResponse.json(
        { error: "Valid Gmail address is required" },
        { status: 400 }
      );
    }

    const existing = db.mailboxSmtp?.[address];
    const cleanPass = body.appPassword?.trim()
      ? normalizeAppPassword(body.appPassword)
      : existing?.appPassword || "";

    if (!cleanPass) {
      return NextResponse.json(
        { error: "Google App Password (16 characters) is required" },
        { status: 400 }
      );
    }

    if (body.verify !== false) {
      const check = await verifyGmailSmtp(gmailAddress, cleanPass);
      if (!check.ok) {
        return NextResponse.json(
          { error: `Gmail verification failed: ${check.error}` },
          { status: 400 }
        );
      }
    }

    const updatedMap = await mutateDb((draft) => {
      if (!draft.mailboxSmtp) draft.mailboxSmtp = {};
      draft.mailboxSmtp[address] = {
        gmailAddress,
        appPassword: cleanPass,
        ...(senderName ? { senderName } : {}),
        updatedAt: new Date().toISOString(),
      };
      return toPublicMailboxSmtpMap(draft.mailboxSmtp);
    });

    return NextResponse.json({
      ok: true,
      mailboxSmtp: updatedMap,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid SMTP configuration payload" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const db = await readDb();
  const session = await requireWorkspaceSession(db, request, {
    adminOnly: true,
  });
  if (!session.ok) {
    return NextResponse.json(
      { error: session.error },
      { status: session.status }
    );
  }

  const address = request.nextUrl.searchParams.get("address")?.trim().toLowerCase();
  if (!address) {
    return NextResponse.json({ error: "address is required" }, { status: 400 });
  }

  const updatedMap = await mutateDb((draft) => {
    if (draft.mailboxSmtp) {
      delete draft.mailboxSmtp[address];
    }
    return toPublicMailboxSmtpMap(draft.mailboxSmtp);
  });

  return NextResponse.json({ ok: true, mailboxSmtp: updatedMap });
}
