import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_CAMPAIGN_TYPES } from "@/config/inbox";
import {
  filterThreadsForUser,
  getAuthenticatedUser,
} from "@/lib/server/auth";
import {
  listMailflareMailboxes,
  resolveMailflareConfig,
} from "@/lib/server/mailflare";
import { mutateDb, readDb } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const campaignParam =
    request.nextUrl.searchParams.get("campaign") ?? "All campaigns";

  const db = await readDb();
  const { user, needsBootstrap } = await getAuthenticatedUser(db, request);
  if (!needsBootstrap && !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userThreads = filterThreadsForUser(db.threads, user);
  const config = resolveMailflareConfig(db.mailflareIntegration);
  const mfMailboxes = config.adminApiKey
    ? (await listMailflareMailboxes(config)).mailboxes
    : [];

  const availableCampaigns = Array.from(
    new Set([
      ...DEFAULT_CAMPAIGN_TYPES,
      ...(db.customCampaignTypes ?? []),
      ...Object.values(db.domainCampaignRules ?? {}).flat(),
      ...userThreads.map((t) => t.campaign),
    ])
  );

  const selectedCampaign =
    campaignParam !== "All campaigns" &&
    availableCampaigns.includes(campaignParam)
      ? campaignParam
      : "All campaigns";

  const scopedThreads =
    selectedCampaign === "All campaigns"
      ? userThreads
      : userThreads.filter((t) => t.campaign === selectedCampaign);

  const totalLeads = scopedThreads.length;
  const outboundSent = scopedThreads.reduce(
    (sum, t) =>
      sum +
      t.messages.filter(
        (m) =>
          m.direction === "outbound" &&
          m.deliveryStatus !== "failed" &&
          m.deliveryStatus !== "local_only"
      ).length,
    0
  );
  const inboundReplies = scopedThreads.reduce(
    (sum, t) =>
      sum + t.messages.filter((m) => m.direction === "inbound").length,
    0
  );
  const qualifiedCount = scopedThreads.filter(
    (t) =>
      t.tag === "Positive" ||
      t.stage === "Interested" ||
      t.stage === "Meeting booked"
  ).length;
  const meetingsCount = scopedThreads.reduce(
    (sum, t) => sum + t.meetings.length,
    0
  );
  const unreadCount = scopedThreads.filter((t) => t.unread).length;
  const replyRate =
    totalLeads > 0
      ? `${((inboundReplies / Math.max(totalLeads, outboundSent || 1)) * 100).toFixed(1)}%`
      : "0%";

  const sentiment = {
    positive: scopedThreads.filter((t) => t.tag === "Positive").length,
    neutral: scopedThreads.filter(
      (t) => t.tag === "Neutral" || t.tag === "Follow-up"
    ).length,
    negative: scopedThreads.filter(
      (t) => t.tag === "Negative" || t.tag === "Unsubscribe"
    ).length,
  };

  const denom = Math.max(totalLeads, 1);
  const stageCount = (pred: (stage: string) => boolean) =>
    scopedThreads.filter((t) => pred(t.stage)).length;

  const newC = stageCount((s) => s === "New");
  const contactedC = stageCount(
    (s) => s === "Contacted" || s === "Follow-up" || s === "Evaluating"
  );
  const qualifiedC = stageCount(
    (s) => s === "Interested" || s === "Qualified" || s === "Meeting request"
  );
  const meetingC = stageCount((s) => s === "Meeting booked");
  const wonC = stageCount((s) => s === "Won" || s === "Closed Won");

  const pipelineStages = [
    {
      label: "New",
      count: newC,
      pct: totalLeads ? Math.round((newC / denom) * 100) : 0,
      color: "#38bdf8",
    },
    {
      label: "Contacted",
      count: contactedC,
      pct: totalLeads ? Math.round((contactedC / denom) * 100) : 0,
      color: "#bdff00",
    },
    {
      label: "Qualified",
      count: qualifiedC,
      pct: totalLeads ? Math.round((qualifiedC / denom) * 100) : 0,
      color: "#a78bfa",
    },
    {
      label: "Meeting",
      count: meetingC,
      pct: totalLeads ? Math.round((meetingC / denom) * 100) : 0,
      color: "#f59e0b",
    },
    {
      label: "Won",
      count: wonC,
      pct: totalLeads ? Math.round((wonC / denom) * 100) : 0,
      color: "#a3e635",
    },
  ];

  const campaignRows = availableCampaigns.map((name, idx) => {
    const campThreads = db.threads.filter((t) => t.campaign === name);
    const sent = campThreads.reduce(
      (s, t) => s + t.messages.filter((m) => m.direction === "outbound").length,
      0
    );
    const replied = campThreads.filter((t) =>
      t.messages.some((m) => m.direction === "inbound")
    ).length;
    const qual = campThreads.filter(
      (t) =>
        t.tag === "Positive" ||
        t.stage === "Interested" ||
        t.stage === "Meeting booked"
    ).length;
    return {
      name,
      sent: String(sent),
      reply: campThreads.length
        ? `${((replied / campThreads.length) * 100).toFixed(1)}%`
        : "0%",
      replyColor: idx % 2 === 0 ? "text-[#c1ed38]" : "text-[#38bdf8]",
      qualified: String(qual),
    };
  });

  const recentActivity = db.threads.slice(0, 4).map((t) => ({
    text: `${t.leadName} (${t.campaign})`,
    time: t.time,
  }));

  const activeMailboxes = mfMailboxes.filter((m) => !m.disabled).length;
  const gmailSmtpCount = Object.values(db.mailboxSmtp ?? {}).filter(
    (c) => Boolean(c?.gmailAddress && c?.appPassword)
  ).length;

  return NextResponse.json({
    campaign: selectedCampaign,
    campaignFilters: ["All campaigns", ...availableCampaigns],
    kpis: {
      totalLeads: String(totalLeads),
      emailsSent: String(outboundSent),
      replyRate,
      qualified: String(qualifiedCount),
      meetings: String(meetingsCount),
      unread: String(unreadCount),
    },
    sentiment,
    pipelineStages,
    campaigns: campaignRows,
    upcomingMeetings: db.upcomingMeetings.slice(0, 5),
    recentActivity,
    tasks: db.teamTasks.slice(0, 5).map((t) => ({
      id: t.id,
      label: t.title,
      done: t.status === "complete",
    })),
    mailboxSummary: {
      activeCount: activeMailboxes,
      totalCount: mfMailboxes.length,
      hasSendKey: Boolean(config.personalApiKey || gmailSmtpCount > 0),
      gmailSmtpCount,
    },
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
      const target = db.teamTasks.find((t) => t.id === body.taskId);
      if (target) {
        target.status = target.status === "complete" ? "todo" : "complete";
      }
      return db.teamTasks.slice(0, 5).map((t) => ({
        id: t.id,
        label: t.title,
        done: t.status === "complete",
      }));
    });

    return NextResponse.json({ tasks: updatedTasks });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
