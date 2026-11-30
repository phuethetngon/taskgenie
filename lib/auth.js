
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import pool from "@/lib/db";

export const SESSION_COOKIE = "taskgenie_session";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const [rows] = await pool.execute(
    `SELECT
        u.id,
        u.full_name AS fullName,
        u.email,
        u.role
     FROM sessions s
     INNER JOIN users u ON s.user_id = u.id
     WHERE s.token_hash = ?
       AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  return rows[0] || null;
}
