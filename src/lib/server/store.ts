import { promises as fs } from "fs";
import path from "path";
import { INITIAL_INBOX_THREADS } from "@/config/inbox";
import { INITIAL_TASKS, UPCOMING_MEETINGS } from "@/config/dashboard";
import type {
  InboxMeeting,
  InboxTag,
  InboxThread,
  MeetingListItem,
  MeetingStatus,
} from "@/types";

export interface DashboardTask {
  id: string;
  label: string;
  done: boolean;
}

export interface UpcomingMeetingRow {
  day: string;
  time: string;
  company: string;
  topic: string;
  isToday: boolean;
}

export interface LeadDeskDb {
  threads: InboxThread[];
  tasks: DashboardTask[];
  upcomingMeetings: UpcomingMeetingRow[];
  rejectedDraftCount: number;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "leaddesk-db.json");

function createInitialDb(): LeadDeskDb {
  return {
    threads: structuredClone(INITIAL_INBOX_THREADS),
    tasks: structuredClone(INITIAL_TASKS),
    upcomingMeetings: structuredClone(UPCOMING_MEETINGS),
    rejectedDraftCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

let writeQueue: Promise<void> = Promise.resolve();

export async function readDb(): Promise<LeadDeskDb> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LeadDeskDb>;
    return {
      threads: Array.isArray(parsed.threads)
        ? parsed.threads
        : structuredClone(INITIAL_INBOX_THREADS),
      tasks: Array.isArray(parsed.tasks)
        ? parsed.tasks
        : structuredClone(INITIAL_TASKS),
      upcomingMeetings: Array.isArray(parsed.upcomingMeetings)
        ? parsed.upcomingMeetings
        : structuredClone(UPCOMING_MEETINGS),
      rejectedDraftCount:
        typeof parsed.rejectedDraftCount === "number"
          ? parsed.rejectedDraftCount
          : 0,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    const initial = createInitialDb();
    await writeDb(initial);
    return initial;
  }
}

export async function writeDb(db: LeadDeskDb): Promise<void> {
  db.updatedAt = new Date().toISOString();
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  });
  await writeQueue;
}

export async function mutateDb<T>(
  updater: (db: LeadDeskDb) => T | Promise<T>
): Promise<T> {
  const db = await readDb();
  const result = await updater(db);
  await writeDb(db);
  return result;
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toDateKey(raw?: string): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return getLocalDateKey(parsed);
}

export function resolveMeetingStatus(
  meeting: InboxMeeting,
  now = new Date()
): MeetingStatus {
  if (meeting.status === "completed" || meeting.status === "missed") {
    return meeting.status;
  }
  if (meeting.scheduledAt) {
    const scheduled = new Date(meeting.scheduledAt);
    if (
      !Number.isNaN(scheduled.getTime()) &&
      scheduled.getTime() < now.getTime() - 15 * 60 * 1000
    ) {
      return "missed";
    }
  }
  return meeting.status ?? "upcoming";
}

export function aggregateMeetings(db: LeadDeskDb, now = new Date()) {
  const todayKey = getLocalDateKey(now);
  const meetings: MeetingListItem[] = [];

  for (const thread of db.threads) {
    for (const m of thread.meetings) {
      const resolvedStatus = resolveMeetingStatus(m, now);
      const isBookedToday = toDateKey(m.bookedAt) === todayKey;
      const isScheduledToday = toDateKey(m.scheduledAt) === todayKey;

      meetings.push({
        ...m,
        threadId: thread.id,
        leadName: thread.leadName,
        initials: thread.initials,
        avatarTone: thread.avatarTone,
        company: thread.company,
        email: thread.email,
        phone: thread.phone,
        mailbox: thread.mailbox,
        campaign: thread.campaign,
        stage: thread.stage,
        fitScore: thread.fitScore,
        resolvedStatus,
        isBookedToday,
        isScheduledToday,
      });
    }
  }

  const orderWeight: Record<MeetingStatus, number> = {
    upcoming: 0,
    missed: 1,
    completed: 2,
  };

  meetings.sort((a, b) => {
    const wDiff = orderWeight[a.resolvedStatus] - orderWeight[b.resolvedStatus];
    if (wDiff !== 0) return wDiff;
    const tA = a.scheduledAt ? new Date(a.scheduledAt).getTime() : 0;
    const tB = b.scheduledAt ? new Date(b.scheduledAt).getTime() : 0;
    return a.resolvedStatus === "upcoming" ? tA - tB : tB - tA;
  });

  const summary = {
    total: meetings.length,
    bookedToday: meetings.filter((m) => m.isBookedToday).length,
    upcoming: meetings.filter((m) => m.resolvedStatus === "upcoming").length,
    missed: meetings.filter((m) => m.resolvedStatus === "missed").length,
    completed: meetings.filter((m) => m.resolvedStatus === "completed").length,
  };

  const leads = db.threads.map((t) => ({
    id: t.id,
    leadName: t.leadName,
    company: t.company,
    email: t.email,
    mailbox: t.mailbox,
    suppressed: Boolean(t.suppressed),
  }));

  return { meetings, summary, leads, todayKey };
}

/** Simple rule-based tagger matching Team Guide v2 Section 6 */
export function classifyInboundReply(text: string): {
  tag: InboxTag;
  suppressed: boolean;
} {
  const lower = text.toLowerCase();
  if (
    lower.includes("unsubscribe") ||
    lower.includes("remove me") ||
    lower.includes("opt out") ||
    lower.includes("stop emailing")
  ) {
    return { tag: "Unsubscribe", suppressed: true };
  }
  if (
    lower.includes("not interested") ||
    lower.includes("no thanks") ||
    lower.includes("not right now")
  ) {
    return { tag: "Negative", suppressed: false };
  }
  if (
    lower.includes("follow up") ||
    lower.includes("tomorrow") ||
    lower.includes("next week") ||
    lower.includes("call me")
  ) {
    return { tag: "Follow-up", suppressed: false };
  }
  if (
    lower.includes("interested") ||
    lower.includes("send details") ||
    lower.includes("let's talk") ||
    lower.includes("sounds good") ||
    lower.includes("book")
  ) {
    return { tag: "Positive", suppressed: false };
  }
  return { tag: "Neutral", suppressed: false };
}

/** Rule-based signature extractor for phones & emails */
export function extractSignatureContacts(text: string) {
  const phones =
    text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g)?.map((p) => p.trim()) ?? [];
  const emails =
    text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  return {
    phones: Array.from(new Set(phones)),
    emails: Array.from(new Set(emails)),
  };
}
