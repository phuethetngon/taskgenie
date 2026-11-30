
export function validateProject(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid project information." };
  }

  const name =
    typeof body.name === "string" ? body.name.trim() : "";

  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : "";

  const status = body.status;

  const dueDate =
    typeof body.dueDate === "string"
      ? body.dueDate.trim() || null
      : null;

  if (!name || name.length > 150) {
    return { error: "Project name must be 1–150 characters." };
  }

  if (description.length > 2000) {
    return { error: "Description is too long." };
  }

  if (!["planned", "in_progress", "completed"].includes(status)) {
    return { error: "Invalid project status." };
  }

  if (dueDate) {
    const parsed = new Date(`${dueDate}T00:00:00Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== dueDate ||
      Number(dueDate.slice(0, 4)) < 1000
    ) {
      return { error: "Invalid due date." };
    }
  }

  return {
    value: { name, description, status, dueDate },
  };
}
