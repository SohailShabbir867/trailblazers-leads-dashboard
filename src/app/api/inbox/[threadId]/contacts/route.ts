import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as { contactId?: string };

    if (!body.contactId) {
      return NextResponse.json(
        { error: "contactId is required" },
        { status: 400 }
      );
    }

    const thread = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return null;

      const found = target.extractedContacts.find(
        (c) => c.id === body.contactId
      );
      if (found && found.type === "phone" && target.phone === "—") {
        target.phone = found.value;
      }
      target.extractedContacts = target.extractedContacts.map((c) =>
        c.id === body.contactId ? { ...c, saved: true } : c
      );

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
