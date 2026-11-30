
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProjectsPanel from "./ProjectsPanel";

async function ProjectsContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <ProjectsPanel
      role={user.role}
      userId={Number(user.id)}
    />
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#100b12] text-pink-300">
          Loading projects...
        </main>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
