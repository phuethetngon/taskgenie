
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import pool from "@/lib/db";
import TasksPanel from "./TasksPanel";

async function TasksContent({ params }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    notFound();
  }

  const [projects] = await pool.execute(
    "SELECT id, name, created_by FROM projects WHERE id = ?",
    [projectId]
  );

  if (projects.length === 0) {
    notFound();
  }

  const project = projects[0];

  const isAdmin = user.role === "admin";

  const isOwner =
    user.role === "project_manager" &&
    Number(project.created_by) === Number(user.id);

  let isMember = false;

  if (user.role === "team_member") {
    const [members] = await pool.execute(
      `SELECT 1
       FROM project_members
       WHERE project_id = ? AND user_id = ?`,
      [projectId, user.id]
    );

    isMember = members.length > 0;
  }

  if (!isAdmin && !isOwner && !isMember) {
    redirect("/projects");
  }

  return (
    
<TasksPanel
  projectId={projectId}
  projectName={project.name}
  role={user.role}
  userId={user.id}
/>

  );
}

export default function TasksPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#100b12] text-pink-300">
          Loading TaskGenie Tasks...
        </main>
      }
    >
      <TasksContent params={params} />
    </Suspense>
  );
}
