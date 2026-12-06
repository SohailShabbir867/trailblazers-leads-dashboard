import { NextRequest, NextResponse } from "next/server";
import {
  aggregateTasks,
  mutateDb,
  readDb,
  resolveActiveUser,
} from "@/lib/server/store";
import type {
  TeamTask,
  TeamTaskCategory,
  TeamTaskPriority,
  TeamTaskStatus,
} from "@/types";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const assigneeId = searchParams.get("assigneeId") ?? "all";
  const status = searchParams.get("status") ?? "all";
  const priority = searchParams.get("priority") ?? "all";
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();

  const db = await readDb();
  const payload = aggregateTasks(db);

  const filtered = payload.tasks.filter((t) => {
    if (assigneeId !== "all" && t.assigneeId !== assigneeId) return false;
    if (status !== "all" && t.status !== status) return false;
    if (priority !== "all" && t.priority !== priority) return false;
    if (search) {
      const hay =
        `${t.title} ${t.description} ${t.assigneeName} ${t.category}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return NextResponse.json({
    ...payload,
    tasks: filtered,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      assigneeId?: string;
      priority?: TeamTaskPriority;
      category?: TeamTaskCategory;
      status?: TeamTaskStatus;
      dueDate?: string;
    };

    const title = body.title?.trim();
    if (!title || !body.assigneeId) {
      return NextResponse.json(
        { error: "title and assigneeId are required" },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
      const assigneeExists = db.users.some((u) => u.id === body.assigneeId);
      if (!assigneeExists) {
        return { error: "Assignee user not found", statusCode: 404 as const };
      }

      const activeUser = resolveActiveUser(db);
      const task: TeamTask = {
        id: `tsk-${Date.now()}`,
        title,
        description: body.description?.trim() ?? "",
        status: body.status ?? "todo",
        priority: body.priority ?? "medium",
        category: body.category ?? "General",
        assigneeId: body.assigneeId!,
        assignedById: activeUser.id,
        dueDate: body.dueDate || new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
      };

      db.teamTasks.unshift(task);
      return { ok: true as const, task, ...aggregateTasks(db) };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
