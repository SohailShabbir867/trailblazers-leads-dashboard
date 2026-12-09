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
      action?: "send" | "edit_and_send" | "reject" | "generate";
      editedBody?: string;
      fromMailbox?: string;
      trackOpens?: boolean;
    };

    if (!body.action) {
      return NextResponse.json(
        { error: "action is required" },
        { status: 400 }
      );
    }

    const authDb = await readDb();
    const session = await requireWorkspaceSession(authDb, request);
    if (!session.ok) {
      return NextResponse.json(
        { error: session.error },
        { status: session.status }
      );
    }

    if (body.action === "reject" || body.action === "generate") {
      const result = await mutateDb((db) => {
        const target = db.threads.find((t) => t.id === threadId);
        if (!target) return { status: 404 as const };

        if (body.action === "reject") {
          target.aiDraft = null;
          db.rejectedDraftCount += 1;
          return { status: 200 as const, thread: target };
        }

        if (target.suppressed) return { status: 403 as const };
        target.aiDraft = {
          id: `draft-${Date.now()}`,
          status: "ready",
          body: `Hi ${target.leadName.split(" ")[0]} — thanks for your note regarding ${target.company}. Happy to share tailored details on ${target.need.toLowerCase()} and walk through next steps on a quick 15-min call: cal.com/devsohail/discovery`,
        };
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
      return NextResponse.json({ thread: result.thread });
    }

    // send or edit_and_send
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
    if (!previewTarget.aiDraft) {
      return NextResponse.json(
        { error: "No pending AI draft" },
        { status: 400 }
      );
    }

    const bodyToSend =
      body.action === "edit_and_send" && body.editedBody?.trim()
        ? body.editedBody.trim()
        : previewTarget.aiDraft.body;

    const activeUser = session.user;
    const fromAddress =
      body.fromMailbox?.trim().toLowerCase() || previewTarget.mailbox;

    const subject =
      previewTarget.messages.length === 0 ||
      previewTarget.subject.startsWith("Re:")
        ? previewTarget.subject
        : `Re: ${previewTarget.subject}`;

    const trackOpens = body.trackOpens !== false;
    const trackingId = trackOpens ? createTrackingId() : undefined;
    const trackedHtml =
      trackOpens && trackingId
        ? buildTrackedEmailHtml(
            bodyToSend,
            trackingId,
            resolveTrackingOrigin(request)
          )
        : undefined;

    const delivery = await sendEmailWithFallback(snapshot, {
      from: fromAddress,
      fromName: activeUser.name,
      to: previewTarget.email,
      subject,
      text: bodyToSend,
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
      if (delivery.sent) {
        target.aiDraft = null;
        target.time = nowLabel;
        if (target.stage === "New" || target.stage === "Review") {
          target.stage = "Contacted";
        }
      } else if (target.aiDraft && bodyToSend) {
        target.aiDraft.body = bodyToSend;
      }
      target.unread = false;
      target.mailbox = fromAddress;
      target.messages.push({
        id: `m-${Date.now()}`,
        senderName: activeUser.name,
        senderEmail: fromAddress,
        direction: "outbound",
        mailbox: fromAddress,
        time: delivery.sent ? nowLabel : `Failed · ${nowLabel}`,
        body: bodyToSend,
        deliveryStatus: delivery.sent ? "sent" : "failed",
        deliveryError: delivery.sent ? undefined : delivery.error,
        trackingId,
        trackOpens,
        sentAtIso: delivery.sent ? sentAtIso : undefined,
        openCount: 0,
      });
      return { status: 200 as const, thread: target };
    });

    if (result.status === 404) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    const failureStatus = delivery.reason === "not_configured" ? 422 : 502;
    return NextResponse.json(
      { thread: result.thread, delivery },
      { status: delivery.sent ? 200 : failureStatus }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
