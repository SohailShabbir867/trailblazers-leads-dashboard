import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const mailbox = request.nextUrl.searchParams.get("mailbox");
  const tag = request.nextUrl.searchParams.get("tag");

  const db = await readDb();
  let threads = db.threads;

  if (mailbox && mailbox !== "All mailboxes") {
    threads = threads.filter((t) => t.mailbox === mailbox);
  }
  if (tag && tag !== "All") {
    threads = threads.filter((t) => t.tag === tag);
  }

  return NextResponse.json({
    threads,
    totalCount: db.threads.length,
    unreadCount: db.threads.filter((t) => t.unread).length,
    updatedAt: db.updatedAt,
  });
}
