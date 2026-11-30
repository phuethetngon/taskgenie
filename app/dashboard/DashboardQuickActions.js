
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const actionStyle =
  "inline-flex items-center justify-center rounded-xl border border-pink-400/30 bg-pink-400/5 px-5 py-3 text-sm font-medium text-pink-300 transition hover:border-pink-400/60 hover:bg-pink-400/10";

const primaryStyle =
  "inline-flex items-center justify-center rounded-xl bg-pink-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-600";

export default function DashboardQuickActions({
  role,
  userId,
}) {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] =
    useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProjects() {
      try {
        const response = await fetch("/api/projects", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load projects."
          );
        }

        const loadedProjects = data.projects || [];

        if (!cancelled) {
          setProjects(loadedProjects);

          if (loadedProjects.length > 0) {
            setSelectedProjectId(
              String(loadedProjects[0].id)
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedProject = projects.find(
    (project) =>
      String(project.id) === selectedProjectId
  );

  const canManageProject =
    selectedProject &&
    (role === "admin" ||
      (role === "project_manager" &&
        Number(selectedProject.createdBy) ===
          Number(userId)));

  return (
    <section className="mt-8 rounded-2xl border border-pink-400/20 bg-[#211520] p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">
          Quick Actions
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Access your project features directly from
          the dashboard.
        </p>
      </div>

      {/* GENERAL ACTIONS */}
      <div className="flex flex-wrap gap-3">
        <Link href="/projects" className={primaryStyle}>
          Manage Projects
        </Link>

        {role === "admin" && (
          
<Link
  href="/admin/users"
  className={primaryStyle}
>
  Manage Users
</Link>

        )}
      </div>

      {/* PROJECT SELECTION */}
      <div className="mt-8 border-t border-white/10 pt-6">
        <label
          htmlFor="quickActionProject"
          className="mb-3 block text-sm font-medium text-gray-300"
        >
          Select Project
        </label>

        {loading ? (
          <p className="text-sm text-gray-400">
            Loading projects...
          </p>
        ) : error ? (
          <p className="text-sm text-red-300">
            {error}
          </p>
        ) : projects.length === 0 ? (
          <p className="text-sm text-gray-400">
            {role === "team_member"
              ? "You have not been assigned to a project yet."
              : "Create a project to access more actions."}
          </p>
        ) : (
          <>
            <select
              id="quickActionProject"
              value={selectedProjectId}
              onChange={(event) =>
                setSelectedProjectId(event.target.value)
              }
              className="w-full rounded-xl border border-white/10 bg-[#140e16] px-4 py-3 text-white outline-none focus:border-pink-400"
            >
              {projects.map((project) => (
                <option
                  key={project.id}
                  value={project.id}
                >
                  {project.name}
                </option>
              ))}
            </select>

            {/* PROJECT QUICK ACTIONS */}
            {selectedProject && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

                <Link
                  href={`/projects/${selectedProject.id}/tasks`}
                  className={actionStyle}
                >
                  View Tasks
                </Link>

                <Link
                  href={`/projects/${selectedProject.id}/tasks`}
                  className={actionStyle}
                >
                  Project Progress
                </Link>

                {canManageProject && (
                  <>
                    <Link
                      href={`/projects/${selectedProject.id}/tasks#create-task`}
                      className={actionStyle}
                    >
                      Create Task
                    </Link>

                    <Link
                      href={`/projects/${selectedProject.id}/members`}
                      className={actionStyle}
                    >
                      Manage Team
                    </Link>

                    <Link
                      href={`/projects/${selectedProject.id}/tasks#task-suggestions`}
                      className={actionStyle}
                    >
                      Task Suggestions
                    </Link>
                  </>
                )}

                {role === "team_member" && (
                  <Link
                    href={`/projects/${selectedProject.id}/tasks`}
                    className={actionStyle}
                  >
                    Update Task Status
                  </Link>
                )}

              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
