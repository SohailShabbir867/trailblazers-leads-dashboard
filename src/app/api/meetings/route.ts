import { NextRequest, NextResponse } from "next/server";
import { aggregateMeetings, readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const filter = searchParams.get("filter") ?? "all";
  const mailbox = searchParams.get("mailbox") ?? "All mailboxes";
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();

  const db = await readDb();
  const { meetings, summary, leads, todayKey } = aggregateMeetings(db);

  const filtered = meetings.filter((m) => {
    if (mailbox !== "All mailboxes" && m.mailbox !== mailbox) return false;
    if (filter === "booked_today" && !m.isBookedToday) return false;
    if (filter === "upcoming" && m.resolvedStatus !== "upcoming") return false;
    if (filter === "missed" && m.resolvedStatus !== "missed") return false;
    if (filter === "completed" && m.resolvedStatus !== "completed") {
      return false;
    }
    if (search) {
      const hay =
        `${m.leadName} ${m.company} ${m.title} ${m.serviceType} ${m.email} ${m.campaign}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return NextResponse.json({
    meetings: filtered,
    summary,
    leads,
    todayKey,
  });
}
