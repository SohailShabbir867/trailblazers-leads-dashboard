import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/store";
import type { InboxMeeting } from "@/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params;
    const body = (await request.json()) as Partial<Omit<InboxMeeting, "id">>;

    if (!body.title?.trim() || !body.when?.trim() || !body.serviceType) {
      return NextResponse.json(
        { error: "title, when, and serviceType are required" },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
      const target = db.threads.find((t) => t.id === threadId);
      if (!target) return null;

      const now = new Date();
      const meeting: InboxMeeting = {
        id: `meet-${Date.now()}`,
        title: body.title!.trim(),
        when: body.when!.trim(),
        serviceType: body.serviceType!,
        joinUrl: body.joinUrl ?? "https://cal.com/devsohail/discovery",
        scheduledAt: body.scheduledAt,
        bookedAt: body.bookedAt ?? now.toISOString(),
        status: body.status ?? "upcoming",
      };

      target.stage = "Meeting booked";
      target.meetings.push(meeting);

      // Mirror booking into Dashboard upcoming meetings
      const parts = meeting.when.split(",");
      const isToday =
        Boolean(meeting.scheduledAt) &&
        meeting.scheduledAt!.slice(0, 10) ===
          `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
            2,
            "0"
          )}-${String(now.getDate()).padStart(2, "0")}`;
      db.upcomingMeetings.unshift({
        day: isToday
          ? "TODAY"
          : (parts[0] ?? "BOOKED").trim().toUpperCase(),
        time: (parts[1] ?? "TBD").trim(),
        company: target.company,
        topic: meeting.serviceType,
        isToday,
      });

      return { thread: target, meeting };
    });

    if (!result) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
