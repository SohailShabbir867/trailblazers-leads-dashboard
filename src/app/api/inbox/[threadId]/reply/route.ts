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
      retryMessageId?: string;
    };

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

    const existingFailedMsg = body.retryMessageId
      ? previewTarget.messages.find((m) => m.id === body.retryMessageId)
      : undefined;

    if (body.retryMessageId && !existingFailedMsg) {
      return NextResponse.json(
        { error: "Message to retry was not found" },
        { status: 404 }
      );
    }

    const text = existingFailedMsg ? existingFailedMsg.body : body.message?.trim();
    if (!text) {
      return NextResponse.json(
        { error: "Reply message cannot be empty" },
        { status: 400 }
      );
    }

    const activeUser = resolveActiveUser(snapshot);
    const fromAddress =
      body.fromMailbox?.trim().toLowerCase() ||
      existingFailedMsg?.mailbox ||
      previewTarget.mailbox;
    const config = resolveMailflareConfig(snapshot.mailflareIntegration);

    const delivery = await sendEmailViaMailflare(config, {
      from: fromAddress,
      to: previewTarget.email,
      subject: previewTarget.subject.startsWith("Re:")
        ? previewTarget.subject
        : `Re: ${previewTarget.subject}`,
      text,
    });

    const nowLabel = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

    const result = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return { status: 404 as const };
      if (target.suppressed) return { status: 403 as const };

      target.unread = false;
      target.mailbox = fromAddress;
      if (delivery.sent) {
        target.time = nowLabel;
        if (target.stage === "New" || target.stage === "Review") {
          target.stage = "Contacted";
        }
      }

      if (body.retryMessageId) {
        const msgTarget = target.messages.find(
          (m) => m.id === body.retryMessageId
        );
        if (msgTarget) {
          msgTarget.deliveryStatus = delivery.sent ? "sent" : "failed";
          msgTarget.deliveryError = delivery.sent ? undefined : delivery.error;
          msgTarget.mailbox = fromAddress;
          msgTarget.senderEmail = fromAddress;
          msgTarget.time = delivery.sent ? nowLabel : msgTarget.time;
        }
      } else {
        target.messages.push({
          id: `m-${Date.now()}`,
          senderName: activeUser.name,
          senderEmail: fromAddress,
          direction: "outbound",
          mailbox: fromAddress,
          time: delivery.sent ? nowLabel : `Failed · ${nowLabel}`,
          body: text,
          deliveryStatus: delivery.sent ? "sent" : "failed",
          deliveryError: delivery.sent ? undefined : delivery.error,
        });
      }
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
      { status: delivery.sent ? 201 : 502 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
