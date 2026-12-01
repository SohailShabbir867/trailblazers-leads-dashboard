import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as { text?: string };
    const text = body.text?.trim();

    if (!text) {
      return NextResponse.json(
        { error: "Note text is required" },
        { status: 400 }
      );
    }

    const thread = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return null;

      target.notes.unshift({
        id: `note-${Date.now()}`,
        text,
        author: "Sohail Shabbir",
        addedAt: "Just now",
      });

      return target;
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    return NextResponse.json({ thread }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
