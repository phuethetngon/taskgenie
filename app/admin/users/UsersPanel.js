
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const roleLabels = {
  admin: "Administrator",
  project_manager: "Project Manager",
  team_member: "Team Member",
};

export default function UsersPanel({ currentUserId }) {
  const [users, setUsers] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const response = await fetch("/api/admin/users", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load users.");
        }

        if (!active) return;

        setUsers(data.users);

        setSelectedRoles(
          Object.fromEntries(
            data.users.map((user) => [user.id, user.role])
          )
        );
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUsers();

    return () => {
      active = false;
    };
  }, []);

  async function updateRole(userId) {
    const role = selectedRoles[userId];

    setSavingId(userId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Update failed.");
      }

      setUsers((previous) =>
        previous.map((user) =>
          user.id === userId ? { ...user, role } : user
        )
      );

      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#100b12] px-5 py-10 text-white md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="text-sm text-pink-400 hover:text-pink-300"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="mt-5 text-3xl font-bold">
              User Management
            </h1>

            <p className="mt-3 text-gray-400">
              Manage user roles and system permissions.
            </p>
          </div>

          <span className="rounded-xl border border-pink-400/20 bg-pink-400/10 px-4 py-2 text-sm text-pink-300">
            Administrator Access
          </span>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total Users",
              value: users.length,
            },
            {
              label: "Project Managers",
              value: users.filter(
                (u) => u.role === "project_manager"
              ).length,
            },
            {
              label: "Team Members",
              value: users.filter(
                (u) => u.role === "team_member"
              ).length,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#211520] p-6"
            >
              <p className="text-sm text-gray-400">
                {item.label}
              </p>

              <p className="mt-3 text-3xl font-bold text-pink-300">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="mb-5 rounded-xl border border-green-400/20 bg-green-400/10 p-4 text-sm text-green-300"
          >
            {success}
          </p>
        )}

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#211520]">
          <div className="border-b border-white/10 p-6">
            <h2 className="text-lg font-semibold">
              Registered Users
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Assign appropriate roles to each user.
            </p>
          </div>

          {loading ? (
            <p className="p-8 text-gray-400">
              Loading users...
            </p>
          ) : users.length === 0 ? (
            <p className="p-8 text-gray-400">
              No users found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-white/[0.04] text-sm text-gray-400">
                  <tr>
                    <th className="px-6 py-4 font-medium">
                      Name
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Email
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Role
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => {
                    const isSelf =
                      user.id === currentUserId;

                    const unchanged =
                      selectedRoles[user.id] === user.role;

                    return (
                      <tr
                        key={user.id}
                        className="border-t border-white/10"
                      >
                        <td className="px-6 py-5 text-sm font-medium">
                          {user.full_name}
                          {isSelf && (
                            <span className="ml-2 text-xs text-pink-400">
                              (You)
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-5 text-sm text-gray-400">
                          {user.email}
                        </td>

                        <td className="px-6 py-5">
                          <select
                            value={
                              selectedRoles[user.id] ??
                              user.role
                            }
                            disabled={isSelf}
                            onChange={(event) =>
                              setSelectedRoles((old) => ({
                                ...old,
                                [user.id]: event.target.value,
                              }))
                            }
                            className="rounded-lg border border-white/10 bg-[#140e16] px-3 py-2 text-sm text-white disabled:opacity-50"
                          >
                            {Object.entries(roleLabels).map(
                              ([value, label]) => (
                                <option
                                  key={value}
                                  value={value}
                                >
                                  {label}
                                </option>
                              )
                            )}
                          </select>
                        </td>

                        <td className="px-6 py-5">
                          <button
                            type="button"
                            onClick={() => updateRole(user.id)}
                            disabled={
                              isSelf ||
                              unchanged ||
                              savingId !== null
                            }
                            className="rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {savingId === user.id
                              ? "Saving..."
                              : "Save"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-5 text-sm text-gray-500">
          Admins cannot modify their own role from this page.
          Only authorized administrators can manage other users.
        </p>
      </div>
    </main>
  );
}
