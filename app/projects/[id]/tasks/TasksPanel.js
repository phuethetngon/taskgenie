
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const emptyForm = {
  title: "",
  description: "",
  assignedTo: "",
  priority: "medium",
  dueDate: "",
};

const inputStyle =
  "w-full rounded-xl border border-white/10 bg-[#140e16] px-4 py-3 text-white outline-none focus:border-pink-400";

const statusLabels = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

const statusColors = {
  todo: "bg-gray-500/10 text-gray-300",
  in_progress: "bg-amber-500/10 text-amber-300",
  completed: "bg-green-500/10 text-green-300",
};

const priorityColors = {
  low: "bg-green-500/10 text-green-300",
  medium: "bg-amber-500/10 text-amber-300",
  high: "bg-red-500/10 text-red-300",
};

async function fetchJson(url) {
  const response = await fetch(url, {
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new Error("SESSION_EXPIRED");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to load data."
    );
  }

  return data;
}


export default function TasksPanel({
  projectId,
  projectName,
  role,
  userId,
}) {

  const router = useRouter();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [updatingTaskId, setUpdatingTaskId] = useState(null);


  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const [suggestions, setSuggestions] = useState([]);
  const [generating, setGenerating] = useState(false);

  const canManage =
    role === "admin" || role === "project_manager";

  const tasksUrl = `/api/projects/${projectId}/tasks`;
  const membersUrl = `/api/projects/${projectId}/members`;

  // LOAD TASKS AND PROJECT MEMBERS
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const tasksData = await fetchJson(tasksUrl);

        if (cancelled) return;

        setTasks(tasksData.tasks || []);

        if (canManage) {
          const membersData = await fetchJson(membersUrl);

          if (cancelled) return;

          setMembers(membersData.members || []);
        }
      } catch (err) {
        if (cancelled) return;

        if (err.message === "SESSION_EXPIRED") {
          router.replace("/login");
          return;
        }

        setError(err.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [projectId, canManage, tasksUrl, membersUrl, router]);

  // REFRESH TASK LIST
  async function refreshTasks() {
    const data = await fetchJson(tasksUrl);
    setTasks(data.tasks || []);
  }

  // FORM INPUT
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // CREATE TASK
  async function handleSubmit(event) {
    event.preventDefault();

    if (!canManage) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await fetch(tasksUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          assignedTo: form.assignedTo || null,
          priority: form.priority,
          dueDate: form.dueDate || null,
        }),
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to create task."
        );
      }

      setForm({ ...emptyForm });

      await refreshTasks();

      setSuccess("Task created successfully!");
    } catch (err) {
      if (err.message === "SESSION_EXPIRED") {
        router.replace("/login");
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

// GENERATE TEMPLATE-BASED TASK SUGGESTIONS
async function generateSuggestions() {
  if (!canManage) return;

  setError("");
  setSuccess("");
  setGenerating(true);

  try {
    const data = await fetchJson(
      `/api/projects/${projectId}/suggest-tasks`
    );

    setSuggestions(data.suggestions || []);

    if (!data.suggestions?.length) {
      setSuccess("No suggestions available.");
    }
  } catch (err) {
    if (err.message === "SESSION_EXPIRED") {
      router.replace("/login");
    } else {
      setError(err.message);
    }
  } finally {
    setGenerating(false);
  }
}

// SELECT A SUGGESTED TASK
function useSuggestion(suggestion) {
  setForm((previous) => ({
    ...previous,
    title: suggestion.title,
    description: suggestion.description,
    priority: suggestion.priority || "medium",
    assignedTo: "",
    dueDate: "",
  }));

  setError("");
  setSuccess(
    "Suggestion added to the form. Review it and click Create Task."
  );

  document.getElementById("taskTitle")?.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
}

// UPDATE TASK STATUS
async function updateTaskStatus(task, newStatus) {
  const allowed =
    canManage ||
    (role === "team_member" &&
      Number(task.assignedTo) === Number(userId));

  if (!allowed || updatingTaskId !== null) return;

  setError("");
  setSuccess("");
  setUpdatingTaskId(task.id);

  try {
    const response = await fetch(
      `/api/projects/${projectId}/tasks/${task.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      }
    );

    if (response.status === 401) {
      router.replace("/login");
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to update task status."
      );
    }

    await refreshTasks();

    setSuccess("Task status updated successfully!");
  } catch (err) {
    if (err.message === "SESSION_EXPIRED") {
      router.replace("/login");
    } else {
      setError(err.message);
    }
  } finally {
    setUpdatingTaskId(null);
  }
}

  // PROJECT PROGRESS
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  const progress =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

  return (
    <main className="min-h-screen bg-[#100b12] px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">

        {/* PAGE HEADER */}
        <div className="mb-9">
          <Link
            href="/projects"
            className="text-sm text-pink-400 hover:text-pink-300"
          >
            ← Back to Projects
          </Link>

          <h1 className="mt-5 text-3xl font-bold">
            Task Management
          </h1>

          <p className="mt-3 text-gray-400">
            Project: {projectName}
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {/* SUCCESS */}
        {success && (
          <p
            role="status"
            className="mb-6 rounded-xl border border-green-400/20 bg-green-500/10 p-4 text-sm text-green-300"
          >
            {success}
          </p>
        )}

        {/* PROGRESS OVERVIEW */}
        <section className="mb-8 rounded-2xl border border-pink-400/20 bg-[#211520] p-6 md:p-8">

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                Project Progress
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Track task completion
              </p>
            </div>

            <span className="text-3xl font-bold text-pink-400">
              {progress}%
            </span>
          </div>

          {/* PROGRESS BAR */}
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-[#140e16]">
            <div
              className="h-full rounded-full bg-pink-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* SUMMARY CARDS */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#140e16] p-5">
              <p className="text-sm text-gray-400">
                Total Tasks
              </p>

              <p className="mt-3 text-2xl font-bold">
                {totalTasks}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#140e16] p-5">
              <p className="text-sm text-gray-400">
                In Progress
              </p>

              <p className="mt-3 text-2xl font-bold text-amber-300">
                {inProgressTasks}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#140e16] p-5">
              <p className="text-sm text-gray-400">
                Completed
              </p>

              <p className="mt-3 text-2xl font-bold text-green-400">
                {completedTasks}
              </p>
            </div>
          </div>
        </section>

        {/* CREATE TASK */}
        {canManage && (
          <section 
            id="create-task"
             className="mb-8 rounded-2xl border border-pink-400/20 bg-[#211520] p-6 md:p-8">

            <h2 className="text-xl font-bold">
              Create New Task
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Add a task and assign it to a project member.
            </p>
                 
{/* TASK SUGGESTIONS DEMO */}
<div 
 id="task-suggestions"
  className="mt-6 rounded-xl border border-pink-400/20 bg-[#140e16] p-5">
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h3 className="text-lg font-semibold text-white">
        Task Suggestions
      </h3>

      <p className="mt-2 text-sm text-gray-400">
        Template-based demo suggestions based on your project.
        No live AI model is used.
      </p>
    </div>

    <button
      type="button"
      onClick={generateSuggestions}
      disabled={generating}
      className="rounded-xl bg-pink-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-600 disabled:opacity-50"
    >
      {generating ? "Generating..." : "Generate Suggestions"}
    </button>
  </div>

  {suggestions.length > 0 && (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {suggestions.map((suggestion, index) => (
        <div
          key={`${suggestion.title}-${index}`}
          className="flex flex-col rounded-xl border border-white/10 bg-[#211520] p-5"
        >
          <h4 className="font-semibold text-white">
            {suggestion.title}
          </h4>

          <p className="mt-3 flex-1 text-sm leading-6 text-gray-400">
            {suggestion.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-lg border border-pink-400/20 px-3 py-1.5 text-xs capitalize text-pink-300">
              {suggestion.priority} Priority
            </span>

            <button
              type="button"
              onClick={() => useSuggestion(suggestion)}
              className="rounded-lg border border-pink-400/30 px-4 py-2 text-sm font-medium text-pink-300 transition hover:bg-pink-400/10"
            >
              Use Suggestion
            </button>
          </div>
        </div>
      ))}
    </div>
  )}
</div>

            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-5"
            >
              {/* TITLE */}
              <div>
                <label
                  htmlFor="taskTitle"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Task Title
                </label>

                <input
                  id="taskTitle"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={200}
                  placeholder="e.g., Design Homepage"
                  required
                  className={inputStyle}
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label
                  htmlFor="taskDescription"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Description
                </label>

                <textarea
                  id="taskDescription"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  maxLength={2000}
                  rows={3}
                  placeholder="Describe the task..."
                  className={inputStyle}
                />
              </div>

              {/* ASSIGNEE AND PRIORITY */}
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="assignedTo"
                    className="mb-2 block text-sm text-gray-300"
                  >
                    Assign To
                  </label>

                  <select
                    id="assignedTo"
                    name="assignedTo"
                    value={form.assignedTo}
                    onChange={handleChange}
                    className={inputStyle}
                  >
                    <option value="">
                      Unassigned
                    </option>

                    {members.map((member) => (
                      <option
                        key={member.id}
                        value={member.id}
                      >
                        {member.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="priority"
                    className="mb-2 block text-sm text-gray-300"
                  >
                    Priority
                  </label>

                  <select
                    id="priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                    className={inputStyle}
                  >
                    <option value="low">
                      Low
                    </option>

                    <option value="medium">
                      Medium
                    </option>

                    <option value="high">
                      High
                    </option>
                  </select>
                </div>
              </div>

              {/* DUE DATE */}
              <div>
                <label
                  htmlFor="taskDueDate"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Due Date (optional)
                </label>

                <input
                  id="taskDueDate"
                  type="date"
                  name="dueDate"
                  value={form.dueDate}
                  onChange={handleChange}
                  className={inputStyle}
                />
              </div>

              {members.length === 0 && (
                <p className="text-sm text-amber-300">
                  No project members available.
                  You can add members from the Manage Team page.
                </p>
              )}

              {/* BUTTONS */}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="rounded-xl bg-pink-500 px-6 py-3 font-semibold text-white transition hover:bg-pink-600 disabled:opacity-50"
                >
                  {saving
                    ? "Creating..."
                    : "Create Task"}
                </button>

                <Link
                  href={`/projects/${projectId}/members`}
                  className="rounded-xl border border-pink-400/30 px-6 py-3 text-sm font-medium text-pink-300 transition hover:bg-pink-400/10"
                >
                  Manage Team
                </Link>
              </div>
            </form>
          </section>
        )}

        {/* TASK LIST */}
        <section className="rounded-2xl border border-white/10 bg-[#211520] p-6 md:p-8">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              Project Tasks
            </h2>

            <span className="text-sm text-gray-400">
              {totalTasks} Tasks
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-gray-400">
              Loading tasks...
            </p>
          ) : tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-10 text-center">

              <p className="font-medium">
                No tasks yet
              </p>

              <p className="mt-2 text-sm text-gray-400">
                {canManage
                  ? "Create your first task using the form above."
                  : "No tasks are available for this project yet."}
              </p>

            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">

              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col rounded-xl border border-white/10 bg-[#140e16] p-6 transition hover:border-pink-400/30"
                >

                  {/* TITLE AND STATUS */}
                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <h3 className="text-lg font-semibold">
                      {task.title}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                        statusColors[task.status] ||
                        statusColors.todo
                      }`}
                    >
                      {statusLabels[task.status] ||
                        task.status}
                    </span>
                  </div>

                  {/* DESCRIPTION */}
                  <p className="mt-4 min-h-12 whitespace-pre-wrap break-words text-sm leading-6 text-gray-400">
                    {task.description ||
                      "No description provided."}
                  </p>

                  {/* TASK DETAILS */}
                  <div className="mt-5 grid grid-cols-2 gap-3">

                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.025] p-3">
                      <p className="text-xs text-gray-500">
                        Assigned To
                      </p>

                      <p className="mt-2 break-words text-sm text-gray-200">
                        {task.assigneeName ||
                          "Unassigned"}
                      </p>
                    </div>

                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.025] p-3">
                      <p className="text-xs text-gray-500">
                        Due Date
                      </p>

                      <p className="mt-2 text-sm text-gray-200">
                        {task.dueDate || "Not set"}
                      </p>
                    </div>
                  </div>

                  {/* PRIORITY */}
                  <div className="mt-5 border-t border-white/10 pt-4">

                    <span
                      className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                        priorityColors[task.priority] ||
                        priorityColors.medium
                      }`}
                    >
                      {task.priority} Priority
                    </span>
                  </div>

{/* UPDATE TASK STATUS */}
{(canManage ||
  (role === "team_member" &&
    Number(task.assignedTo) === Number(userId))) && (
  <div className="mt-5">
    <label
      htmlFor={`task-status-${task.id}`}
      className="mb-2 block text-sm font-medium text-gray-300"
    >
      Update Task Status
    </label>

    <select
      id={`task-status-${task.id}`}
      value={task.status}
      onChange={(event) =>
        updateTaskStatus(task, event.target.value)
      }
      disabled={updatingTaskId !== null}
      className={inputStyle}
    >
      <option value="todo">To Do</option>
      <option value="in_progress">In Progress</option>
      <option value="completed">Completed</option>
    </select>
  </div>
)}

                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
