import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as {
      action?: "send" | "edit_and_send" | "reject" | "generate";
      editedBody?: string;
    };

    if (!body.action) {
      return NextResponse.json(
        { error: "action is required" },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return { status: 404 as const };

      if (body.action === "reject") {
        // Delete rejected draft text completely and increment content-free counter (Team Guide v2 Page 10)
        target.aiDraft = null;
        db.rejectedDraftCount += 1;
        return { status: 200 as const, thread: target };
      }

      if (body.action === "generate") {
        if (target.suppressed) return { status: 403 as const };
        target.aiDraft = {
          id: `draft-${Date.now()}`,
          status: "ready",
          body: `Hi ${target.leadName.split(" ")[0]} — thanks for your note regarding ${target.company}. Happy to share tailored details on ${target.need.toLowerCase()} and walk through next steps on a quick 15-min call: cal.com/devsohail/discovery`,
        };
        return { status: 200 as const, thread: target };
      }

      // send or edit_and_send
      if (target.suppressed) return { status: 403 as const };
      if (!target.aiDraft) {
        return { status: 400 as const, error: "No pending AI draft" };
      }

      const bodyToSend =
        body.action === "edit_and_send" && body.editedBody?.trim()
          ? body.editedBody.trim()
          : target.aiDraft.body;

      target.aiDraft = null;
      target.unread = false;
      target.time = "Just now";
      target.messages.push({
        id: `m-${Date.now()}`,
        senderName: "Sohail Shabbir",
        senderEmail: target.mailbox,
        direction: "outbound",
        mailbox: target.mailbox,
        time: "Just now",
        body: bodyToSend,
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
    if (result.status === 400) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ thread: result.thread });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
