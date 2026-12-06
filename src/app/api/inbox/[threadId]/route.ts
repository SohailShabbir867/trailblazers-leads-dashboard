import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/store";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as {
      unread?: boolean;
      campaign?: string;
      category?: string;
      mailbox?: string;
      stage?: string;
    };

    const thread = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return null;
      if (typeof body.unread === "boolean") {
        target.unread = body.unread;
      }
      if (body.campaign?.trim()) {
        target.campaign = body.campaign.trim();
      }
      if (body.category?.trim()) {
        target.category = body.category.trim();
      }
      if (body.mailbox?.trim()) {
        target.mailbox = body.mailbox.trim().toLowerCase();
      }
      if (body.stage?.trim()) {
        target.stage = body.stage.trim();
      }
      return target;
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    return NextResponse.json({ thread });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
