import { NextRequest, NextResponse } from "next/server";
import {
  CAMPAIGN_FILTERS,
  CAMPAIGN_ROWS,
  CAMPAIGN_SCALE,
  KPI_BY_FILTER,
  PIPELINE_STAGES,
  RECENT_ACTIVITY,
  type CampaignFilter,
} from "@/config/dashboard";
import { mutateDb, readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const campaignParam =
    request.nextUrl.searchParams.get("campaign") ?? "All campaigns";
  const campaign: CampaignFilter = CAMPAIGN_FILTERS.includes(
    campaignParam as CampaignFilter
  )
    ? (campaignParam as CampaignFilter)
    : "All campaigns";

  const db = await readDb();

  return NextResponse.json({
    campaign,
    kpis: KPI_BY_FILTER[campaign],
    campaignScale: CAMPAIGN_SCALE[campaign],
    pipelineStages: PIPELINE_STAGES,
    campaigns: CAMPAIGN_ROWS,
    upcomingMeetings: db.upcomingMeetings,
    recentActivity: RECENT_ACTIVITY,
    tasks: db.tasks,
    rejectedDraftCount: db.rejectedDraftCount,
    updatedAt: db.updatedAt,
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { taskId?: string };
    if (!body.taskId) {
      return NextResponse.json(
        { error: "taskId is required" },
        { status: 400 }
      );
    }

    const updatedTasks = await mutateDb((db) => {
      db.tasks = db.tasks.map((t) =>
        t.id === body.taskId ? { ...t, done: !t.done } : t
      );
      return db.tasks;
    });

    return NextResponse.json({ tasks: updatedTasks });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
