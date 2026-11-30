
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import UsersPanel from "./UsersPanel";

async function AdminContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!can(user, "users.manage")) {
    redirect("/dashboard");
  }

  return <UsersPanel currentUserId={Number(user.id)} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#100b12] text-pink-300">
          Checking permissions...
        </main>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
