import { NextRequest, NextResponse } from "next/server";
import { aggregateMeetings, mutateDb } from "@/lib/server/store";
import type { InboxMeeting, MeetingStatus } from "@/types";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ meetingId: string }> }
) {
  try {
    const { meetingId } = await params;
    const body = (await request.json()) as {
      status?: MeetingStatus;
      when?: string;
      scheduledAt?: string;
      title?: string;
      serviceType?: InboxMeeting["serviceType"];
    };

    const updated = await mutateDb((db) => {
      let found: InboxMeeting | null = null;
      for (const thread of db.threads) {
        const target = thread.meetings.find((m) => m.id === meetingId);
        if (target) {
          if (body.when?.trim()) target.when = body.when.trim();
          if (body.scheduledAt) target.scheduledAt = body.scheduledAt;
          if (body.title?.trim()) target.title = body.title.trim();
          if (body.serviceType) target.serviceType = body.serviceType;
          if (body.status) {
            target.status = body.status;
            if (body.status === "upcoming") {
              if (
                !body.scheduledAt &&
                target.scheduledAt &&
                new Date(target.scheduledAt).getTime() < Date.now()
              ) {
                delete target.scheduledAt;
              }
              thread.stage = "Meeting booked";
            }
          }
          found = target;
          break;
        }
      }
      if (!found) return null;
      return { meeting: found, ...aggregateMeetings(db) };
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Meeting not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
