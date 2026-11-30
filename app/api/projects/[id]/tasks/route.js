
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

async function checkProjectAccess(params, write = false) {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Unauthorized", status: 401 };
  }

  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    return { error: "Invalid project ID", status: 400 };
  }

  const [projects] = await pool.execute(
    "SELECT created_by FROM projects WHERE id = ?",
    [projectId]
  );

  if (projects.length === 0) {
    return { error: "Project not found", status: 404 };
  }

  const isAdmin = user.role === "admin";

  const isOwner =
    user.role === "project_manager" &&
    Number(projects[0].created_by) === Number(user.id);

  let isMember = false;

  if (!write && user.role === "team_member") {
    const [membership] = await pool.execute(
      `SELECT 1 FROM project_members
       WHERE project_id = ? AND user_id = ?`,
      [projectId, user.id]
    );

    isMember = membership.length > 0;
  }

  const allowed = write
    ? isAdmin || isOwner
    : isAdmin || isOwner || isMember;

  if (!allowed) {
    return { error: "Access denied", status: 403 };
  }

  return { user, projectId };
}

// GET - View tasks within a permitted project
export async function GET(request, { params }) {
  try {
    const access = await checkProjectAccess(params);

    if (access.error) {
      return Response.json(
        { message: access.error },
        { status: access.status }
      );
    }

    const [tasks] = await pool.execute(
      `SELECT
         t.id,
         t.project_id AS projectId,
         t.title,
         t.description,
         t.assigned_to AS assignedTo,
         u.full_name AS assigneeName,
         t.status,
         t.priority,
         DATE_FORMAT(t.due_date, '%Y-%m-%d') AS dueDate
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.project_id = ?
       ORDER BY t.created_at DESC, t.id DESC`,
      [access.projectId]
    );

    return Response.json(
      { tasks },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET tasks error:", error);

    return Response.json(
      { message: "Unable to load tasks." },
      { status: 500 }
    );
  }
}

// POST - Create and assign a task
export async function POST(request, { params }) {
  try {
    const origin = request.headers.get("origin");

    if (origin !== new URL(request.url).origin) {
      return Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      );
    }

    const access = await checkProjectAccess(params, true);

    if (access.error) {
      return Response.json(
        { message: access.error },
        { status: access.status }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body.title !== "string") {
      return Response.json(
        { message: "Task title is required." },
        { status: 400 }
      );
    }

    const title = body.title.trim();

    if (!title || title.length > 200) {
      return Response.json(
        { message: "Task title must be 1-200 characters." },
        { status: 400 }
      );
    }

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    if (description.length > 2000) {
      return Response.json(
        { message: "Description is too long." },
        { status: 400 }
      );
    }

    const priority = body.priority || "medium";

    if (!["low", "medium", "high"].includes(priority)) {
      return Response.json(
        { message: "Invalid priority." },
        { status: 400 }
      );
    }

    const dueDate = body.dueDate || null;

    if (
      dueDate !== null &&
      (typeof dueDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
        !Number.isFinite(Date.parse(`${dueDate}T00:00:00Z`)) ||
        new Date(`${dueDate}T00:00:00Z`)
          .toISOString()
          .slice(0, 10) !== dueDate)
    ) {
      return Response.json(
        { message: "Invalid due date." },
        { status: 400 }
      );
    }

    let assignedTo = null;

    if (body.assignedTo !== null &&
        body.assignedTo !== undefined &&
        body.assignedTo !== "") {

      assignedTo = Number(body.assignedTo);

      if (!Number.isSafeInteger(assignedTo) ||
          assignedTo <= 0) {
        return Response.json(
          { message: "Invalid assignee." },
          { status: 400 }
        );
      }

      const [members] = await pool.execute(
        `SELECT 1
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = ?
           AND pm.user_id = ?
           AND u.role = 'team_member'`,
        [access.projectId, assignedTo]
      );

      if (members.length === 0) {
        return Response.json(
          { message: "Assign a Team Member from this project." },
          { status: 400 }
        );
      }
    }

    const [result] = await pool.execute(
      `INSERT INTO tasks
       (project_id, title, description,
        assigned_to, created_by, status,
        priority, due_date)
       VALUES (?, ?, ?, ?, ?, 'todo', ?, ?)`,
      [
        access.projectId,
        title,
        description,
        assignedTo,
        access.user.id,
        priority,
        dueDate,
      ]
    );

    return Response.json(
      {
        message: "Task created successfully!",
        taskId: result.insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST tasks error:", error);

    return Response.json(
      { message: "Unable to create task." },
      { status: 500 }
    );
  }
}
