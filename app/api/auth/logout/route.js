
import pool from "@/lib/db";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export async function POST(request) {
  const origin = request.headers.get("origin");

  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { message: "Forbidden." },
      { status: 403 }
    );
  }

  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;

    if (token && /^[a-f0-9]{64}$/.test(token)) {
      const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

      await pool.execute(
        "DELETE FROM sessions WHERE token_hash = ?",
        [tokenHash]
      );
    }

    const response = NextResponse.redirect(
      new URL("/login", request.url),
      303
    );

    response.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Logout error:", error.code || error.message);

    return NextResponse.json(
      { message: "Unable to log out." },
      { status: 500 }
    );
  }
}
