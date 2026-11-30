
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { validateProject } from "@/lib/project-utils";

function sameOrigin(request) {
  const origin = request.headers.get("origin");

  return origin === new URL(request.url).origin;
}

// GET — List permitted projects
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return Response.json(
        { message: "Unauthorized." },
        { status: 401 }
      );
    }

    if (!can(user, "projects.view")) {
      return Response.json(
        { message: "Forbidden." },
        { status: 403 }
      );
    }

    let sql = `
      SELECT
        p.id,
        p.name,
        p.description,
        p.status,
        DATE_FORMAT(p.due_date, '%Y-%m-%d') AS dueDate,
        p.created_by AS createdBy,
        u.full_name AS ownerName
      FROM projects p
      JOIN users u ON u.id = p.created_by
    `;

    const values = [];

    if (user.role === "project_manager") {
      sql += " WHERE p.created_by = ?";
      values.push(user.id);
    } else if (user.role === "team_member") {
      sql += `
        WHERE EXISTS (
          SELECT 1
          FROM project_members pm
          WHERE pm.project_id = p.id
            AND pm.user_id = ?
        )
      `;
      values.push(user.id);
    }

    sql += " ORDER BY p.id DESC";

    const [projects] = await pool.execute(sql, values);

    return Response.json(
      { projects },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Projects GET error:", error);

    return Response.json(
      { message: "Unable to load projects." },
      { status: 500 }
    );
  }
}

// POST — Create a project
export async function POST(request) {
  try {
    if (!sameOrigin(request)) {
      return Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      );
    }

    const user = await getCurrentUser();

    if (!user) {
      return Response.json(
        { message: "Unauthorized." },
        { status: 401 }
      );
    }

    if (!can(user, "projects.create")) {
      return Response.json(
        { message: "You cannot create projects." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const result = validateProject(body);

    if (result.error) {
      return Response.json(
        { message: result.error },
        { status: 400 }
      );
    }

    const { name, description, status, dueDate } = result.value;

    const [created] = await pool.execute(
      `INSERT INTO projects
       (name, description, status, due_date, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [name, description, status, dueDate, user.id]
    );

    return Response.json(
      {
        message: "Project created successfully!",
        projectId: created.insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Projects POST error:", error);

    return Response.json(
      { message: "Unable to create project." },
      { status: 500 }
    );
  }
}
