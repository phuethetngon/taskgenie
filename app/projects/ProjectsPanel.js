"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const emptyForm = {
  name: "",
  description: "",
  status: "planned",
  dueDate: "",
};

const statusLabels = {
  planned: "Planned",
  in_progress: "In Progress",
  completed: "Completed",
};

const statusColors = {
  planned: "bg-gray-500/10 text-gray-300",
  in_progress: "bg-amber-500/10 text-amber-300",
  completed: "bg-green-500/10 text-green-300",
};

const inputStyle =
  "w-full rounded-xl border border-white/10 bg-[#140e16] px-4 py-3 text-white outline-none focus:border-pink-400";

// Fetch projects from the backend
async function fetchProjects() {
  const response = await fetch("/api/projects", {
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new Error("SESSION_EXPIRED");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to load projects."
    );
  }

  return data.projects;
}

export default function ProjectsPanel({ role, userId }) {
  const router = useRouter();

  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canCreate =
    role === "admin" || role === "project_manager";

  // Load projects when the page opens
  useEffect(() => {
    let cancelled = false;

    async function loadInitialProjects() {
      try {
        const data = await fetchProjects();

        if (!cancelled) {
          setProjects(data);
        }
      } catch (err) {
        if (!cancelled) {
          if (err.message === "SESSION_EXPIRED") {
            router.replace("/login");
            return;
          }

          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialProjects();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Refresh projects after create, edit, or delete
  async function refreshProjects() {
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (err) {
      if (err.message === "SESSION_EXPIRED") {
        router.replace("/login");
        return;
      }

      throw err;
    }
  }

  // Handle form changes
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Reset create/edit form
  function resetForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
  }

  // Start editing a project
  function startEditing(project) {
    setEditingId(project.id);

    setForm({
      name: project.name,
      description: project.description || "",
      status: project.status,
      dueDate: project.dueDate || "",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Create or update project
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    const isEditing = editingId !== null;

    try {
      const response = await fetch(
        isEditing
          ? `/api/projects/${editingId}`
          : "/api/projects",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save project."
        );
      }

      resetForm();
      await refreshProjects();

      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Delete project
  async function deleteProject(project) {
    const confirmed = window.confirm(
      `Delete "${project.name}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(project.id);

    try {
      const response = await fetch(
        `/api/projects/${project.id}`,
        {
          method: "DELETE",
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete project."
        );
      }

      if (editingId === project.id) {
        resetForm();
      }

      await refreshProjects();

      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#100b12] px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">

        {/* PAGE HEADER */}
        <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="text-sm text-pink-400 hover:text-pink-300"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="mt-5 text-3xl font-bold">
              Project Management
            </h1>

            <p className="mt-3 text-gray-400">
              Organize projects, deadlines, and progress.
            </p>
          </div>

          <span className="rounded-xl border border-pink-400/20 bg-pink-400/10 px-4 py-2 text-sm text-pink-300">
            TaskGenie Workspace
          </span>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <p
            role="alert"
            className="mb-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {/* SUCCESS MESSAGE */}
        {success && (
          <p
            role="status"
            className="mb-5 rounded-xl bg-green-500/10 p-4 text-sm text-green-300"
          >
            {success}
          </p>
        )}

        {/* CREATE / EDIT PROJECT */}
        {canCreate && (
          <section className="mb-9 rounded-2xl border border-pink-400/20 bg-[#211520] p-6 md:p-8">
            <h2 className="text-xl font-bold">
              {editingId !== null
                ? "Edit Project"
                : "Create New Project"}
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Enter the project information below.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-5"
            >

              {/* PROJECT NAME */}
              <div>
                <label
                  htmlFor="projectName"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Project Name
                </label>

                <input
                  id="projectName"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={150}
                  placeholder="e.g., Website Development"
                  required
                  className={inputStyle}
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label
                  htmlFor="description"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Description
                </label>

                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  maxLength={2000}
                  rows={3}
                  placeholder="Describe the project..."
                  className={inputStyle}
                />
              </div>

              {/* STATUS AND DUE DATE */}
              <div className="grid gap-5 md:grid-cols-2">

                <div>
                  <label
                    htmlFor="status"
                    className="mb-2 block text-sm text-gray-300"
                  >
                    Project Status
                  </label>

                  <select
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={inputStyle}
                  >
                    <option value="planned">
                      Planned
                    </option>

                    <option value="in_progress">
                      In Progress
                    </option>

                    <option value="completed">
                      Completed
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dueDate"
                    className="mb-2 block text-sm text-gray-300"
                  >
                    Due Date (optional)
                  </label>

                  <input
                    id="dueDate"
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={handleChange}
                    className={inputStyle}
                  />
                </div>
              </div>

              {/* FORM BUTTONS */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-pink-500 px-6 py-3 font-semibold text-white transition hover:bg-pink-600 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Save Changes"
                    : "Create Project"}
                </button>

                {editingId !== null && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-white/20 px-6 py-3 text-gray-300 hover:bg-white/5"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>
        )}

        {/* PROJECTS LIST */}
        <section className="rounded-2xl border border-white/10 bg-[#211520] p-6 md:p-8">

          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              Projects
            </h2>

            <span className="text-sm text-gray-400">
              {projects.length} total
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-gray-400">
              Loading projects...
            </p>
          ) : projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-10 text-center">
              <p className="font-medium">
                No projects available
              </p>

              <p className="mt-2 text-sm text-gray-400">
                {canCreate
                  ? "Create your first project using the form above."
                  : "You haven't been assigned to a project yet."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => {
                const canManage =
                  role === "admin" ||
                  (role === "project_manager" &&
                    Number(project.createdBy) === Number(userId));

                return (
                  <article
                    key={project.id}
                    className="flex h-full flex-col rounded-2xl border border-white/10 bg-[#160f18] p-6 transition-colors duration-200 hover:border-pink-400/30"
                  >
                    {/* PROJECT TITLE AND STATUS */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="min-w-0 flex-1 break-words text-xl font-semibold tracking-tight text-white">
                        {project.name}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
                          statusColors[project.status] || statusColors.planned
                        }`}
                      >
                        {statusLabels[project.status] || project.status}
                      </span>
                    </div>

                    {/* DESCRIPTION */}
                    <p className="mt-4 min-h-12 whitespace-pre-wrap break-words text-sm leading-7 text-gray-400">
                      {project.description || "No description provided."}
                    </p>

                    {/* INFORMATION CARDS */}
                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
                        <p className="text-xs text-gray-500">Project Owner</p>
                        <p className="mt-2 break-words text-sm font-medium text-gray-200">
                          {project.ownerName}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
                        <p className="text-xs text-gray-500">Due Date</p>
                        <p className="mt-2 text-sm font-medium text-gray-200">
                          {project.dueDate || "Not set"}
                        </p>
                      </div>
                    </div>

                    {/* ADMIN / OWNER'S ACTIONS — ONE ALIGNED ROW */}
                    
{/* PROJECT ACTIONS - ALL ROLES CAN VIEW TASKS */}
<div className="mt-auto pt-6">
  <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">

    {/* VIEW TASKS - ALL ROLES */}
    <Link
      href={`/projects/${project.id}/tasks`}
      className="inline-flex items-center justify-center rounded-lg bg-pink-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600"
    >
      View Tasks
    </Link>

    {/* ADMIN AND PROJECT OWNER ONLY */}
    {canManage && (
      <>
        <Link
          href={`/projects/${project.id}/members`}
          className="inline-flex items-center justify-center rounded-lg border border-pink-400/30 px-5 py-2.5 text-sm font-medium text-pink-300 transition hover:bg-pink-400/10"
        >
          Manage Team
        </Link>

        <button
          type="button"
          onClick={() => startEditing(project)}
          className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-gray-200 transition hover:border-pink-400/40 hover:bg-white/5"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={() => deleteProject(project)}
          disabled={deletingId !== null}
          className="rounded-lg border border-red-400/20 px-5 py-2.5 text-sm font-medium text-red-300 transition hover:border-red-400/40 hover:bg-red-400/10 disabled:opacity-50 sm:ml-auto"
        >
          {deletingId === project.id ? "Deleting..." : "Delete"}
        </button>
      </>
    )}
  </div>
</div>

                    
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}