
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can, ROLES } from "@/lib/permissions";

async function checkAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      error: Response.json(
        { message: "Unauthorized. Please log in." },
        { status: 401 }
      ),
    };
  }

  if (!can(user, "users.manage")) {
    return {
      error: Response.json(
        { message: "Forbidden. Admin access required." },
        { status: 403 }
      ),
    };
  }

  return { user };
}

// GET — Only admins can view the users list
export async function GET() {
  try {
    const check = await checkAdmin();
    if (check.error) return check.error;

    const [users] = await pool.execute(
      `SELECT id, full_name, email, role, created_at
       FROM users
       ORDER BY id DESC
       LIMIT 100`
    );

    return Response.json(
      { users },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Users GET error:", error.code || error.message);

    return Response.json(
      { message: "Unable to load users." },
      { status: 500 }
    );
  }
}

// PATCH — Only admins can change user roles
export async function PATCH(request) {
  try {
    const check = await checkAdmin();
    if (check.error) return check.error;

    // Protect against cross-site role-change requests
    const origin = request.headers.get("origin");
    const expectedOrigin = new URL(request.url).origin;

    if (!origin || origin !== expectedOrigin) {
      return Response.json(
        { message: "Forbidden origin." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    const userId = Number(body?.userId);
    const role = body?.role;

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      !ROLES.includes(role)
    ) {
      return Response.json(
        { message: "Invalid user ID or role." },
        { status: 400 }
      );
    }

    // Admins cannot change their own role here.
    if (userId === Number(check.user.id)) {
      return Response.json(
        { message: "You cannot change your own role." },
        { status: 403 }
      );
    }

    const [users] = await pool.execute(
      "SELECT id FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return Response.json(
        { message: "User not found." },
        { status: 404 }
      );
    }

    await pool.execute(
      "UPDATE users SET role = ? WHERE id = ?",
      [role, userId]
    );

    return Response.json({
      message: "User role updated successfully.",
    });
  } catch (error) {
    console.error("Users PATCH error:", error.code || error.message);

    return Response.json(
      { message: "Unable to update user role." },
      { status: 500 }
    );
  }
}
