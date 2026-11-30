
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import pool from "@/lib/db";
import MembersPanel from "./MembersPanel";

async function MembersContent({ params }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!can(user, "tasks.assign")) {
    redirect("/projects");
  }

  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    notFound();
  }

  const [projects] = await pool.execute(
    "SELECT name, created_by FROM projects WHERE id = ?",
    [projectId]
  );

  if (projects.length === 0) {
    notFound();
  }

  if (
    user.role !== "admin" &&
    Number(projects[0].created_by) !== Number(user.id)
  ) {
    redirect("/projects");
  }

  return (
    <MembersPanel
      projectId={projectId}
      projectName={projects[0].name}
    />
  );
}

export default function MembersPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#100b12] p-10 text-pink-300">
          Loading team...
        </main>
      }
    >
      <MembersContent params={params} />
    </Suspense>
  );
}
