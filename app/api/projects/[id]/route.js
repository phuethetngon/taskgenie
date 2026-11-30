
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { validateProject } from "@/lib/project-utils";

async function authorize(request, params) {
  const origin = request.headers.get("origin");

  if (origin !== new URL(request.url).origin) {
    return {
      error: Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      ),
    };
  }

  const user = await getCurrentUser();

  if (!user) {
    return {
      error: Response.json(
        { message: "Unauthorized." },
        { status: 401 }
      ),
    };
  }

  if (!can(user, "projects.manage")) {
    return {
      error: Response.json(
        { message: "Forbidden." },
        { status: 403 }
      ),
    };
  }

  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    return {
      error: Response.json(
        { message: "Invalid project ID." },
        { status: 400 }
      ),
    };
  }

  const [rows] = await pool.execute(
    "SELECT created_by FROM projects WHERE id = ? LIMIT 1",
    [projectId]
  );

  if (rows.length === 0) {
    return {
      error: Response.json(
        { message: "Project not found." },
        { status: 404 }
      ),
    };
  }

  // Admin can manage all projects.
  // Project Managers can only manage their own.
  if (
    user.role !== "admin" &&
    Number(rows[0].created_by) !== Number(user.id)
  ) {
    return {
      error: Response.json(
        { message: "You cannot manage this project." },
        { status: 403 }
      ),
    };
  }

  return { user, projectId };
}

// PATCH — Edit project
export async function PATCH(request, { params }) {
  try {
    const check = await authorize(request, params);
    if (check.error) return check.error;

    const body = await request.json().catch(() => null);
    const result = validateProject(body);

    if (result.error) {
      return Response.json(
        { message: result.error },
        { status: 400 }
      );
    }

    const { name, description, status, dueDate } = result.value;

    await pool.execute(
      `UPDATE projects
       SET name = ?,
           description = ?,
           status = ?,
           due_date = ?
       WHERE id = ?`,
      [name, description, status, dueDate, check.projectId]
    );

    return Response.json({
      message: "Project updated successfully!",
    });
  } catch (error) {
    console.error("Projects PATCH error:", error);

    return Response.json(
      { message: "Unable to update project." },
      { status: 500 }
    );
  }
}

// DELETE — Delete project
export async function DELETE(request, { params }) {
  try {
    const check = await authorize(request, params);
    if (check.error) return check.error;

    await pool.execute(
      "DELETE FROM projects WHERE id = ?",
      [check.projectId]
    );

    return Response.json({
      message: "Project deleted successfully!",
    });
  } catch (error) {
    console.error("Projects DELETE error:", error);

    return Response.json(
      { message: "Unable to delete project." },
      { status: 500 }
    );
  }
}
