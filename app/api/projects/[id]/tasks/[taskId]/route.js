
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    // Verify logged-in user
    const user = await getCurrentUser();

    if (!user) {
      return Response.json(
        { message: "Unauthorized." },
        { status: 401 }
      );
    }

    // Verify request origin
    if (
      request.headers.get("origin") !==
      new URL(request.url).origin
    ) {
      return Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      );
    }

    // Read project and task IDs
    const { id, taskId } = await params;

    const projectId = Number(id);
    const currentTaskId = Number(taskId);

    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0 ||
      !Number.isSafeInteger(currentTaskId) ||
      currentTaskId <= 0
    ) {
      return Response.json(
        { message: "Invalid project or task ID." },
        { status: 400 }
      );
    }

    // Validate status
    const body = await request.json().catch(() => null);
    const status = body?.status;

    if (
      !["todo", "in_progress", "completed"].includes(status)
    ) {
      return Response.json(
        { message: "Invalid task status." },
        { status: 400 }
      );
    }

    // Find task and project owner
    const [tasks] = await pool.execute(
      `SELECT
         t.id,
         t.assigned_to,
         p.created_by
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.id = ?
         AND t.project_id = ?`,
      [currentTaskId, projectId]
    );

    if (tasks.length === 0) {
      return Response.json(
        { message: "Task not found." },
        { status: 404 }
      );
    }

    const task = tasks[0];

    const isAdmin = user.role === "admin";

    const isManager =
      user.role === "project_manager" &&
      Number(task.created_by) === Number(user.id);

    let isAssignedMember = false;

    if (
      user.role === "team_member" &&
      Number(task.assigned_to) === Number(user.id)
    ) {
      const [membership] = await pool.execute(
        `SELECT 1
         FROM project_members
         WHERE project_id = ?
           AND user_id = ?`,
        [projectId, user.id]
      );

      isAssignedMember = membership.length > 0;
    }

    if (!isAdmin && !isManager && !isAssignedMember) {
      return Response.json(
        { message: "You cannot update this task." },
        { status: 403 }
      );
    }

    // Update task status
    await pool.execute(
      `UPDATE tasks
       SET status = ?
       WHERE id = ? AND project_id = ?`,
      [status, currentTaskId, projectId]
    );

    return Response.json({
      message: "Task status updated successfully!",
      status,
    });

  } catch (error) {
    console.error("Update task status error:", error);

    return Response.json(
      { message: "Unable to update task status." },
      { status: 500 }
    );
  }
}
