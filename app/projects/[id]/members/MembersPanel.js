
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function MembersPanel({
  projectId,
  projectName,
}) {
  const [members, setMembers] = useState([]);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const apiUrl = `/api/projects/${projectId}/members`;

  useEffect(() => {
    let active = true;

    async function loadInitialMembers() {
      try {
        const response = await fetch(apiUrl, {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message);
        }

        if (active) {
          setMembers(data.members);
          setAvailableUsers(data.availableUsers);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitialMembers();

    return () => {
      active = false;
    };
  }, [apiUrl]);

  async function refreshMembers() {
    const response = await fetch(apiUrl, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message);
    }

    setMembers(data.members);
    setAvailableUsers(data.availableUsers);
    setSelectedUser("");
  }

  async function addMember(event) {
    event.preventDefault();

    if (!selectedUser) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: Number(selectedUser),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      await refreshMembers();
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.fullName}?`)) {
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(apiUrl, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: member.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      await refreshMembers();
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#100b12] px-6 py-10 text-white">
      <div className="mx-auto max-w-4xl">

        <Link
          href="/projects"
          className="text-sm text-pink-400 hover:text-pink-300"
        >
          ← Back to Projects
        </Link>

        <h1 className="mt-6 text-3xl font-bold">
          Manage Team
        </h1>

        <p className="mt-3 text-gray-400">
          Project: {projectName}
        </p>

        {error && (
          <p className="mt-6 rounded-xl bg-red-500/10 p-4 text-red-300">
            {error}
          </p>
        )}

        {success && (
          <p className="mt-6 rounded-xl bg-green-500/10 p-4 text-green-300">
            {success}
          </p>
        )}

        <section className="mt-8 rounded-2xl border border-pink-400/20 bg-[#211520] p-6">
          <h2 className="text-xl font-bold">
            Add Team Member
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Select a registered Team Member to add to this project.
          </p>

          <form
            onSubmit={addMember}
            className="mt-6 flex flex-col gap-3 sm:flex-row"
          >
            <select
              value={selectedUser}
              onChange={(event) =>
                setSelectedUser(event.target.value)
              }
              disabled={loading || busy}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#140e16] px-4 py-3 text-white"
            >
              <option value="">Select Team Member</option>

              {availableUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.fullName} ({user.email})
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={!selectedUser || busy}
              className="rounded-xl bg-pink-500 px-6 py-3 font-semibold hover:bg-pink-600 disabled:opacity-50"
            >
              {busy ? "Saving..." : "Add Member"}
            </button>
          </form>

          {!loading && availableUsers.length === 0 && (
            <p className="mt-4 text-sm text-gray-400">
              No additional Team Members are available.
              You can register a new account if needed.
            </p>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-[#211520] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Project Members
            </h2>

            <span className="text-sm text-pink-300">
              {members.length} Members
            </span>
          </div>

          {loading ? (
            <p className="mt-6 text-gray-400">
              Loading members...
            </p>
          ) : members.length === 0 ? (
            <p className="mt-6 text-gray-400">
              No Team Members assigned yet.
            </p>
          ) : (
            <div className="mt-6 space-y-3">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#140e16] p-4"
                >
                  <div>
                    <p className="font-medium">
                      {member.fullName}
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      {member.email}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeMember(member)}
                    className="rounded-lg border border-red-400/30 px-4 py-2 text-sm text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
