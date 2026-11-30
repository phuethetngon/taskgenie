
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";

async function checkAccess(params) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      error: Response.json(
        { message: "Unauthorized." },
        { status: 401 }
      ),
    };
  }

  if (!can(user, "tasks.assign")) {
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

  const [projects] = await pool.execute(
    "SELECT created_by FROM projects WHERE id = ?",
    [projectId]
  );

  if (projects.length === 0) {
    return {
      error: Response.json(
        { message: "Project not found." },
        { status: 404 }
      ),
    };
  }

  if (
    user.role !== "admin" &&
    Number(projects[0].created_by) !== Number(user.id)
  ) {
    return {
      error: Response.json(
        { message: "You cannot manage this project." },
        { status: 403 }
      ),
    };
  }

  return { projectId };
}

function validOrigin(request) {
  return (
    request.headers.get("origin") ===
    new URL(request.url).origin
  );
}

// GET — View current and available members
export async function GET(request, { params }) {
  try {
    const access = await checkAccess(params);
    if (access.error) return access.error;

    const [members] = await pool.execute(
      `SELECT u.id, u.full_name AS fullName,
              u.email, u.role
       FROM project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ?
       ORDER BY u.full_name`,
      [access.projectId]
    );

    const [availableUsers] = await pool.execute(
      `SELECT u.id, u.full_name AS fullName, u.email
       FROM users u
       WHERE u.role = 'team_member'
       AND NOT EXISTS (
         SELECT 1
         FROM project_members pm
         WHERE pm.project_id = ?
           AND pm.user_id = u.id
       )
       ORDER BY u.full_name`,
      [access.projectId]
    );

    return Response.json(
      { members, availableUsers },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Members GET error:", error);

    return Response.json(
      { message: "Unable to load members." },
      { status: 500 }
    );
  }
}

// POST — Add a Team Member
export async function POST(request, { params }) {
  try {
    if (!validOrigin(request)) {
      return Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      );
    }

    const access = await checkAccess(params);
    if (access.error) return access.error;

    const body = await request.json().catch(() => null);
    const userId = Number(body?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return Response.json(
        { message: "Invalid user." },
        { status: 400 }
      );
    }

    const [users] = await pool.execute(
      `SELECT id FROM users
       WHERE id = ? AND role = 'team_member'`,
      [userId]
    );

    if (users.length === 0) {
      return Response.json(
        { message: "Select a valid Team Member." },
        { status: 400 }
      );
    }

    await pool.execute(
      `INSERT INTO project_members (project_id, user_id)
       VALUES (?, ?)`,
      [access.projectId, userId]
    );

    return Response.json(
      { message: "Team Member added successfully!" },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return Response.json(
        { message: "User is already a project member." },
        { status: 409 }
      );
    }

    console.error("Members POST error:", error);

    return Response.json(
      { message: "Unable to add member." },
      { status: 500 }
    );
  }
}

// DELETE — Remove a Team Member
export async function DELETE(request, { params }) {
  try {
    if (!validOrigin(request)) {
      return Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      );
    }

    const access = await checkAccess(params);
    if (access.error) return access.error;

    const body = await request.json().catch(() => null);
    const userId = Number(body?.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return Response.json(
        { message: "Invalid user." },
        { status: 400 }
      );
    }

    const [result] = await pool.execute(
      `DELETE FROM project_members
       WHERE project_id = ? AND user_id = ?`,
      [access.projectId, userId]
    );

    if (result.affectedRows === 0) {
      return Response.json(
        { message: "Member not found." },
        { status: 404 }
      );
    }

    return Response.json({
      message: "Member removed successfully.",
    });
  } catch (error) {
    console.error("Members DELETE error:", error);

    return Response.json(
      { message: "Unable to remove member." },
      { status: 500 }
    );
  }
}
