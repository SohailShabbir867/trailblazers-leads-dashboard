import { NextRequest, NextResponse } from "next/server";
import {
  resolveMailflareConfig,
  sendEmailViaMailflare,
} from "@/lib/server/mailflare";
import { mutateDb, readDb, resolveActiveUser } from "@/lib/server/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as {
      message?: string;
      fromMailbox?: string;
    };
    const text = body.message?.trim();

    if (!text) {
      return NextResponse.json(
        { error: "Reply message cannot be empty" },
        { status: 400 }
      );
    }

    const snapshot = await readDb();
    const previewTarget = snapshot.threads.find((t) => t.id === threadId);
    if (!previewTarget) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }
    if (previewTarget.suppressed) {
      return NextResponse.json(
        { error: "Recipient is on the suppression list" },
        { status: 403 }
      );
    }

    const activeUser = resolveActiveUser(snapshot);
    const fromAddress =
      body.fromMailbox?.trim().toLowerCase() || previewTarget.mailbox;
    const config = resolveMailflareConfig(snapshot.mailflareIntegration);

    const delivery = await sendEmailViaMailflare(config, {
      from: fromAddress,
      to: previewTarget.email,
      subject: previewTarget.subject.startsWith("Re:")
        ? previewTarget.subject
        : `Re: ${previewTarget.subject}`,
      text,
    });

    const result = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return { status: 404 as const };
      if (target.suppressed) return { status: 403 as const };

      target.unread = false;
      target.time = "Just now";
      target.mailbox = fromAddress;
      target.messages.push({
        id: `m-${Date.now()}`,
        senderName: activeUser.name,
        senderEmail: fromAddress,
        direction: "outbound",
        mailbox: fromAddress,
        time: "Just now",
        body: text,
        deliveryStatus: delivery.sent ? "sent" : "local_only",
        deliveryError: delivery.sent ? undefined : delivery.error,
      });
      return { status: 200 as const, thread: target };
    });

    if (result.status === 404) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }
    if (result.status === 403) {
      return NextResponse.json(
        { error: "Recipient is on the suppression list" },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { thread: result.thread, delivery },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
