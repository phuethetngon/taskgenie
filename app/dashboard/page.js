
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import DashboardQuickActions from "./DashboardQuickActions";

const roleSettings = {
  admin: {
    title: "Administrator Dashboard",
    description:
      "Manage users, oversee projects, and control system access.",
    permissions: [
      "Manage users and roles",
      "View all projects",
      "Create and manage projects",
      "Generate task suggestions (demo)",
      "Assign tasks and monitor progress",
    ],
  },

  project_manager: {
    title: "Project Manager Dashboard",
    description:
      "Plan projects, generate tasks, and manage your team.",
    permissions: [
      "Create projects",
      "Edit and delete managed projects",
      "Generate task suggestions (demo)",
      "Assign tasks to team members",
      "Monitor project progress",
    ],
  },

  team_member: {
    title: "Team Member Dashboard",
    description:
      "Stay organized and monitor your assigned work.",
    permissions: [
      "View permitted projects",
      "View assigned tasks",
      "Update assigned task status",
      "Track project progress",
    ],
  },
};

async function DashboardContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const settings = roleSettings[user.role];

  if (!settings) {
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-[#100b12] text-white">

      {/* HEADER */}
      <header className="border-b border-white/10 bg-[#170f18]">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-5">

          {/* LOGO */}
          <Link
            href="/"
            className="shrink-0 text-2xl font-bold tracking-tight"
          >
            Task
            <span className="text-pink-400">
              Genie
            </span>
          </Link>

          {/* RIGHT NAVIGATION */}
          <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-5">

            {/* PROJECTS - ALL ROLES */}
            <Link
              href="/projects"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-xl border border-pink-400/30 bg-pink-400/5 px-5 py-2.5 text-sm font-medium text-pink-300 transition hover:border-pink-400/60 hover:bg-pink-400/10"
            >
              Projects
            </Link>

            {/* ADMIN ONLY */}
            {user.role === "admin" && (
              <Link
                href="/admin/users"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-xl border border-pink-400/30 bg-pink-400/5 px-5 py-2.5 text-sm font-medium text-pink-300 transition hover:border-pink-400/60 hover:bg-pink-400/10"
              >
                Manage Users
              </Link>
            )}

            {/* USERNAME */}
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pink-500/20 text-sm font-bold text-pink-300">
                {user.fullName.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="max-w-32 truncate text-sm font-medium text-white">
                  {user.fullName}
                </p>

                <p className="text-xs capitalize text-gray-400">
                  {user.role.replaceAll("_", " ")}
                </p>
              </div>

            </div>

            {/* LOGOUT */}
            <form
              action="/api/auth/logout"
              method="POST"
            >
              <button
                type="submit"
                className="whitespace-nowrap rounded-xl border border-pink-400/30 px-5 py-2.5 text-sm font-medium text-pink-300 transition hover:bg-pink-400/10"
              >
                Logout
              </button>
            </form>

          </div>
        </nav>
      </header>

      {/* DASHBOARD CONTENT */}
      <div className="mx-auto max-w-7xl px-6 py-12">

        {/* WELCOME SECTION */}
        <div className="mb-10">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-pink-400">
            TaskGenie Workspace
          </p>

          <h1 className="text-3xl font-bold sm:text-4xl">
            Welcome, {user.fullName}
          </h1>

          <p className="mt-3 text-gray-400">
            {settings.description}
          </p>
        </div>

        {/* INFORMATION CARDS */}
        <div className="grid gap-6 md:grid-cols-3">

          {/* ROLE */}
          <div className="rounded-2xl border border-pink-400/20 bg-[#211520] p-6">
            <p className="text-sm text-gray-400">
              Account Role
            </p>

            <h2 className="mt-3 text-xl font-bold text-pink-300">
              {user.role
                .replaceAll("_", " ")
                .toUpperCase()}
            </h2>
          </div>

          {/* STATUS */}
          <div className="rounded-2xl border border-white/10 bg-[#211520] p-6">
            <p className="text-sm text-gray-400">
              Account Status
            </p>

            <h2 className="mt-3 text-xl font-bold text-green-400">
              Active
            </h2>
          </div>

          {/* WORKSPACE */}
          <div className="rounded-2xl border border-white/10 bg-[#211520] p-6">
            <p className="text-sm text-gray-400">
              Workspace
            </p>

            <h2 className="mt-3 text-xl font-bold">
              {settings.title}
            </h2>
          </div>

        </div>

        {/* QUICK ACTIONS */}
        <DashboardQuickActions
          role={user.role}
          userId={user.id}
        />

        {/* PERMISSIONS SECTION */}
        <section className="mt-8 rounded-2xl border border-pink-400/20 bg-[#211520] p-8">

          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              {settings.title}
            </h2>

            <p className="mt-3 text-gray-400">
              Your role is configured for the following features:
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {settings.permissions.map((permission) => (
              <div
                key={permission}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#140e16] p-4"
              >
                <span className="text-lg text-pink-400">
                  ✓
                </span>

                <span className="text-gray-200">
                  {permission}
                </span>
              </div>
            ))}
          </div>

        </section>

      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#100b12] text-pink-300">
          Loading TaskGenie...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
