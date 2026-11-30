
import pool from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { message: "Invalid registration data." },
        { status: 400 }
      );
    }

    const { fullName, email, password } = body;

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return Response.json(
        { message: "All fields are required." },
        { status: 400 }
      );
    }

    const name = fullName.trim();
    const userEmail = email.trim().toLowerCase();

    if (!name || name.length > 100) {
      return Response.json(
        { message: "Enter a valid full name." },
        { status: 400 }
      );
    }

    if (
      userEmail.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail)
    ) {
      return Response.json(
        { message: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return Response.json(
        { message: "Password must be at least 8 characters and no more than 72 bytes." },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // New accounts always receive the team_member role.
    // Users cannot choose their own privileges.
    await pool.execute(
      `INSERT INTO users
       (full_name, email, password_hash, role)
       VALUES (?, ?, ?, 'team_member')`,
      [name, userEmail, hashedPassword]
    );

    return Response.json(
      { message: "Account created successfully!" },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return Response.json(
        { message: "This email is already registered." },
        { status: 409 }
      );
    }

    console.error("Registration error:", error.code || error.message);

    return Response.json(
      { message: "Unable to create account." },
      { status: 500 }
    );
  }
}
