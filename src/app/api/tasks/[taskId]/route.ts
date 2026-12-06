import { NextRequest, NextResponse } from "next/server";
import { aggregateTasks, mutateDb } from "@/lib/server/store";
import type {
  TeamTaskCategory,
  TeamTaskPriority,
  TeamTaskStatus,
} from "@/types";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const body = (await request.json()) as {
      status?: TeamTaskStatus;
      priority?: TeamTaskPriority;
      category?: TeamTaskCategory;
      assigneeId?: string;
      title?: string;
      description?: string;
      dueDate?: string;
    };

    const result = await mutateDb((db) => {
      const target = db.teamTasks.find((t) => t.id === taskId);
      if (!target) return { error: "Task not found", statusCode: 404 as const };

      if (body.assigneeId) {
        if (!db.users.some((u) => u.id === body.assigneeId)) {
          return {
            error: "Assignee user not found",
            statusCode: 404 as const,
          };
        }
        target.assigneeId = body.assigneeId;
      }
      if (body.status) target.status = body.status;
      if (body.priority) target.priority = body.priority;
      if (body.category) target.category = body.category;
      if (body.title?.trim()) target.title = body.title.trim();
      if (typeof body.description === "string") {
        target.description = body.description.trim();
      }
      if (body.dueDate) target.dueDate = body.dueDate;

      return { ok: true as const, task: target, ...aggregateTasks(db) };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const { taskId } = await params;
  const result = await mutateDb((db) => {
    const exists = db.teamTasks.some((t) => t.id === taskId);
    if (!exists) return null;
    db.teamTasks = db.teamTasks.filter((t) => t.id !== taskId);
    return aggregateTasks(db);
  });

  if (!result) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json(result);
}
