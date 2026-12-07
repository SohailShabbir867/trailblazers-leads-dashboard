import { promises as fs } from "fs";
import path from "path";
import { Pool } from "pg";
import {
  DEFAULT_DOMAIN_CAMPAIGN_RULES,
  INITIAL_INBOX_THREADS,
} from "@/config/inbox";
import { INITIAL_TASKS, UPCOMING_MEETINGS } from "@/config/dashboard";
import { INITIAL_TEAM_TASKS, INITIAL_USERS } from "@/config/users";
import type {
  InboxMeeting,
  InboxTag,
  InboxThread,
  MeetingListItem,
  MeetingStatus,
  TeamTask,
  TeamTaskListItem,
  WorkspaceUser,
} from "@/types";
import { toPublicUser } from "./auth";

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

export interface MailflareIntegrationSecrets {
  baseUrl?: string;
  mcpUrl?: string;
  adminApiKey?: string;
  personalApiKey?: string;
  webhookSecret?: string;
}

export interface MailboxSmtpCredential {
  gmailAddress: string;
  appPassword: string;
  senderName?: string;
  updatedAt: string;
}

export interface LeadDeskDb {
  threads: InboxThread[];
  tasks: DashboardTask[];
  upcomingMeetings: UpcomingMeetingRow[];
  rejectedDraftCount: number;
  users: WorkspaceUser[];
  activeUserId: string;
  teamTasks: TeamTask[];
  domainCampaignRules: Record<string, string[]>;
  customCampaignTypes: string[];
  mailflareIntegration: MailflareIntegrationSecrets;
  mailboxSmtp: Record<string, MailboxSmtpCredential>;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "leaddesk-db.json");

const globalForDb = globalThis as unknown as {
  __leaddeskPool?: Pool;
  __leaddeskSchemaPromise?: Promise<void>;
};

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getPgPool(): Pool | null {
  const conn = process.env.DATABASE_URL?.trim();
  if (!conn) return null;
  if (!globalForDb.__leaddeskPool) {
    globalForDb.__leaddeskPool = new Pool({
      connectionString: conn,
      max: 10,
    });
  }
  return globalForDb.__leaddeskPool;
}

async function ensurePgSchema(pool: Pool): Promise<void> {
  if (!globalForDb.__leaddeskSchemaPromise) {
    globalForDb.__leaddeskSchemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS leaddesk_state (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS leaddesk_domain_campaigns (
          domain TEXT PRIMARY KEY,
          campaigns JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })();
  }
  await globalForDb.__leaddeskSchemaPromise;
}

export async function checkDatabaseHealth(): Promise<{
  backend: "postgresql" | "json";
  ok: boolean;
  detail: string;
}> {
  const pool = getPgPool();
  if (!pool) {
    return {
      backend: "json",
      ok: true,
      detail: "Local .data/leaddesk-db.json (set DATABASE_URL for PostgreSQL)",
    };
  }
  try {
    await ensurePgSchema(pool);
    await pool.query("SELECT 1");
    return { backend: "postgresql", ok: true, detail: "Connected (Docker Postgres)" };
  } catch (err) {
    return {
      backend: "postgresql",
      ok: false,
      detail: err instanceof Error ? err.message : "PostgreSQL connection failed",
    };
  }
}

function createInitialDb(): LeadDeskDb {
  return {
    threads: structuredClone(INITIAL_INBOX_THREADS),
    tasks: structuredClone(INITIAL_TASKS),
    upcomingMeetings: structuredClone(UPCOMING_MEETINGS),
    rejectedDraftCount: 0,
    users: structuredClone(INITIAL_USERS),
    activeUserId: INITIAL_USERS[0]?.id ?? "usr-1",
    teamTasks: structuredClone(INITIAL_TEAM_TASKS),
    domainCampaignRules: structuredClone(DEFAULT_DOMAIN_CAMPAIGN_RULES),
    customCampaignTypes: [],
    mailflareIntegration: {},
    mailboxSmtp: {},
    updatedAt: new Date().toISOString(),
  };
}

function normalizeDb(parsed: Partial<LeadDeskDb>): LeadDeskDb {
  const users =
    Array.isArray(parsed.users) && parsed.users.length > 0
      ? parsed.users
      : structuredClone(INITIAL_USERS);
  const activeUserId =
    typeof parsed.activeUserId === "string" &&
    users.some((u) => u.id === parsed.activeUserId)
      ? parsed.activeUserId
      : users[0]?.id ?? "usr-1";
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
    users,
    activeUserId,
    teamTasks: Array.isArray(parsed.teamTasks)
      ? parsed.teamTasks
      : structuredClone(INITIAL_TEAM_TASKS),
    domainCampaignRules:
      parsed.domainCampaignRules &&
      typeof parsed.domainCampaignRules === "object"
        ? parsed.domainCampaignRules
        : structuredClone(DEFAULT_DOMAIN_CAMPAIGN_RULES),
    customCampaignTypes: Array.isArray(parsed.customCampaignTypes)
      ? parsed.customCampaignTypes
      : [],
    mailflareIntegration:
      parsed.mailflareIntegration &&
      typeof parsed.mailflareIntegration === "object"
        ? parsed.mailflareIntegration
        : {},
    mailboxSmtp:
      parsed.mailboxSmtp && typeof parsed.mailboxSmtp === "object"
        ? parsed.mailboxSmtp
        : {},
    updatedAt: parsed.updatedAt ?? new Date().toISOString(),
  };
}

let writeQueue: Promise<void> = Promise.resolve();

export async function readDb(): Promise<LeadDeskDb> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgSchema(pool);
    const res = await pool.query<{ data: Partial<LeadDeskDb> }>(
      "SELECT data FROM leaddesk_state WHERE id = 'primary'"
    );
    if (res.rows[0]?.data) {
      return normalizeDb(res.rows[0].data);
    }
    const initial = createInitialDb();
    await writeDb(initial);
    return initial;
  }

  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LeadDeskDb>;
    return normalizeDb(parsed);
  } catch {
    const initial = createInitialDb();
    await writeDb(initial);
    return initial;
  }
}

export async function writeDb(db: LeadDeskDb): Promise<void> {
  db.updatedAt = new Date().toISOString();
  const pool = getPgPool();
  if (pool) {
    await ensurePgSchema(pool);
    await pool.query(
      `INSERT INTO leaddesk_state (id, data, updated_at)
       VALUES ('primary', $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [JSON.stringify(db)]
    );
    return;
  }

  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  });
  await writeQueue;
}

export async function mutateDb<T>(
  updater: (db: LeadDeskDb) => T | Promise<T>
): Promise<T> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgSchema(pool);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const existingRes = await client.query<{ data: Partial<LeadDeskDb> }>(
        "SELECT data FROM leaddesk_state WHERE id = 'primary' FOR UPDATE"
      );
      const db = existingRes.rows[0]?.data
        ? normalizeDb(existingRes.rows[0].data)
        : createInitialDb();
      const result = await updater(db);
      db.updatedAt = new Date().toISOString();
      await client.query(
        `INSERT INTO leaddesk_state (id, data, updated_at)
         VALUES ('primary', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [JSON.stringify(db)]
      );
      for (const [domain, campaigns] of Object.entries(
        db.domainCampaignRules
      )) {
        await client.query(
          `INSERT INTO leaddesk_domain_campaigns (domain, campaigns, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (domain) DO UPDATE SET campaigns = EXCLUDED.campaigns, updated_at = NOW()`,
          [domain, JSON.stringify(campaigns)]
        );
      }
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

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

export function aggregateMeetings(
  db: LeadDeskDb,
  now = new Date(),
  scopedThreads?: InboxThread[]
) {
  const sourceThreads = scopedThreads ?? db.threads;
  const todayKey = getLocalDateKey(now);
  const meetings: MeetingListItem[] = [];

  for (const thread of sourceThreads) {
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

  const leads = sourceThreads.map((t) => ({
    id: t.id,
    leadName: t.leadName,
    company: t.company,
    email: t.email,
    mailbox: t.mailbox,
    suppressed: Boolean(t.suppressed),
  }));

  return { meetings, summary, leads, todayKey };
}

export function resolveActiveUser(db: LeadDeskDb): WorkspaceUser {
  return (
    db.users.find((u) => u.id === db.activeUserId) ??
    db.users[0] ??
    INITIAL_USERS[0]
  );
}

export function aggregateUsers(db: LeadDeskDb) {
  const activeUser = toPublicUser(resolveActiveUser(db));
  const publicUsers = db.users.map(toPublicUser);
  const taskCountsByUser: Record<string, { open: number; done: number }> = {};

  for (const t of db.teamTasks) {
    if (!taskCountsByUser[t.assigneeId]) {
      taskCountsByUser[t.assigneeId] = { open: 0, done: 0 };
    }
    if (t.status === "complete") {
      taskCountsByUser[t.assigneeId].done += 1;
    } else {
      taskCountsByUser[t.assigneeId].open += 1;
    }
  }

  const summary = {
    total: publicUsers.length,
    admins: publicUsers.filter((u) => u.role === "Admin").length,
    managers: publicUsers.filter((u) => u.role === "Manager").length,
    sdrs: publicUsers.filter((u) => u.role === "SDR").length,
    active: publicUsers.filter((u) => u.status === "Active").length,
    openTasks: db.teamTasks.filter((t) => t.status !== "complete").length,
  };

  return {
    users: publicUsers,
    activeUser,
    activeUserId: activeUser.id,
    taskCountsByUser,
    summary,
  };
}

export function aggregateTasks(db: LeadDeskDb) {
  const activeUser = toPublicUser(resolveActiveUser(db));
  const publicUsers = db.users.map(toPublicUser);
  const userMap = new Map(publicUsers.map((u) => [u.id, u]));

  const priorityWeight: Record<TeamTask["priority"], number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  const tasks: TeamTaskListItem[] = db.teamTasks.map((task) => {
    const assignee = userMap.get(task.assigneeId) ?? publicUsers[0];
    const assigner = userMap.get(task.assignedById) ?? publicUsers[0];

    return {
      ...task,
      assigneeName: assignee?.name ?? "Unassigned",
      assigneeInitials: assignee?.initials ?? "NA",
      assigneeTone:
        assignee?.avatarTone ?? "bg-[#232933] text-[#cbd5e1] border-slate-400/30",
      assigneeRole: assignee?.role ?? "SDR",
      assignedByName: assigner?.name ?? "Admin",
    };
  });

  tasks.sort((a, b) => {
    if (a.status === "complete" && b.status !== "complete") return 1;
    if (a.status !== "complete" && b.status === "complete") return -1;
    const pDiff = priorityWeight[a.priority] - priorityWeight[b.priority];
    if (pDiff !== 0) return pDiff;
    return a.dueDate.localeCompare(b.dueDate);
  });

  const summary = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "todo").length,
    onboarding: tasks.filter((t) => t.status === "onboarding").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    complete: tasks.filter((t) => t.status === "complete").length,
    highPriority: tasks.filter(
      (t) =>
        t.status !== "complete" &&
        (t.priority === "high" || t.priority === "urgent")
    ).length,
  };

  return {
    tasks,
    users: publicUsers,
    activeUser,
    summary,
  };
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
