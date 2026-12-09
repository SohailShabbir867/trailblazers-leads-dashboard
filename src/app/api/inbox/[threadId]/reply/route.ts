import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceSession } from "@/lib/server/auth";
import { sendEmailWithFallback } from "@/lib/server/smtp";
import { mutateDb, readDb } from "@/lib/server/store";
import {
  buildTrackedEmailHtml,
  createTrackingId,
  resolveTrackingOrigin,
} from "@/lib/server/tracking";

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
      trackOpens?: boolean;
    };

    const snapshot = await readDb();
    const session = await requireWorkspaceSession(snapshot, request);
    if (!session.ok) {
      return NextResponse.json(
        { error: session.error },
        { status: session.status }
      );
    }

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

    const activeUser = session.user;
    const fromAddress =
      body.fromMailbox?.trim().toLowerCase() ||
      existingFailedMsg?.mailbox ||
      previewTarget.mailbox;

    const subject =
      previewTarget.messages.length === 0 ||
      previewTarget.subject.startsWith("Re:")
        ? previewTarget.subject
        : `Re: ${previewTarget.subject}`;

    const trackOpens = body.trackOpens !== false;
    const trackingId = trackOpens
      ? existingFailedMsg?.trackingId || createTrackingId()
      : undefined;
    const trackedHtml =
      trackOpens && trackingId
        ? buildTrackedEmailHtml(text, trackingId, resolveTrackingOrigin(request))
        : undefined;

    const delivery = await sendEmailWithFallback(snapshot, {
      from: fromAddress,
      fromName: activeUser.name,
      to: previewTarget.email,
      subject,
      text,
      html: trackedHtml,
    });

    const sentAtIso = new Date().toISOString();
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
          if (delivery.sent) {
            msgTarget.sentAtIso = sentAtIso;
            msgTarget.trackOpens = trackOpens;
            if (trackingId) msgTarget.trackingId = trackingId;
            msgTarget.openCount = msgTarget.openCount ?? 0;
          }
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
          trackingId,
          trackOpens,
          sentAtIso: delivery.sent ? sentAtIso : undefined,
          openCount: 0,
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

    const failureStatus = delivery.reason === "not_configured" ? 422 : 502;
    return NextResponse.json(
      { thread: result.thread, delivery },
      { status: delivery.sent ? 201 : failureStatus }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
