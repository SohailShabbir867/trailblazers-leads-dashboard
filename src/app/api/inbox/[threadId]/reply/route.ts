import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as { message?: string };
    const text = body.message?.trim();

    if (!text) {
      return NextResponse.json(
        { error: "Reply message cannot be empty" },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return { status: 404 as const };
      if (target.suppressed) return { status: 403 as const };

      target.unread = false;
      target.time = "Just now";
      target.messages.push({
        id: `m-${Date.now()}`,
        senderName: "Sohail Shabbir",
        senderEmail: target.mailbox,
        direction: "outbound",
        mailbox: target.mailbox,
        time: "Just now",
        body: text,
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

    return NextResponse.json({ thread: result.thread }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
