
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const websiteTasks = [
  {
    title: "Gather Website Requirements",
    description:
      "Identify the website goals, target users, and required features.",
    priority: "high",
  },
  {
    title: "Design Homepage Wireframe",
    description:
      "Create the initial homepage layout and navigation structure.",
    priority: "high",
  },
  {
    title: "Develop Responsive Pages",
    description:
      "Build website pages that work on desktop, tablet, and mobile.",
    priority: "high",
  },
  {
    title: "Test and Deploy Website",
    description:
      "Test functionality, fix issues, and prepare the website for deployment.",
    priority: "medium",
  },
];

const mobileTasks = [
  {
    title: "Define App Requirements",
    description:
      "Identify the main features and user requirements.",
    priority: "high",
  },
  {
    title: "Design App Interface",
    description:
      "Create wireframes and screen layouts.",
    priority: "high",
  },
  {
    title: "Develop Core Features",
    description:
      "Implement the application's main functionality.",
    priority: "high",
  },
  {
    title: "Test Application",
    description:
      "Test the application and fix any identified issues.",
    priority: "medium",
  },
];

const generalTasks = [
  {
    title: "Define Project Requirements",
    description:
      "Document project goals, scope, and expected outcomes.",
    priority: "high",
  },
  {
    title: "Create Project Plan",
    description:
      "Identify milestones, responsibilities, and deadlines.",
    priority: "high",
  },
  {
    title: "Implement Project Activities",
    description:
      "Complete the planned project deliverables.",
    priority: "medium",
  },
  {
    title: "Review Project Results",
    description:
      "Evaluate the completed work and prepare the final deliverables.",
    priority: "medium",
  },
];

export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return Response.json(
        { message: "Unauthorized." },
        { status: 401 }
      );
    }

    if (
      user.role !== "admin" &&
      user.role !== "project_manager"
    ) {
      return Response.json(
        { message: "Access denied." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const projectId = Number(id);

    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0
    ) {
      return Response.json(
        { message: "Invalid project ID." },
        { status: 400 }
      );
    }

    const [projects] = await pool.execute(
      `SELECT id, name, description, created_by
       FROM projects
       WHERE id = ?`,
      [projectId]
    );

    if (projects.length === 0) {
      return Response.json(
        { message: "Project not found." },
        { status: 404 }
      );
    }

    const project = projects[0];

    if (
      user.role === "project_manager" &&
      Number(project.created_by) !== Number(user.id)
    ) {
      return Response.json(
        { message: "You cannot manage this project." },
        { status: 403 }
      );
    }

    const projectText =
      `${project.name} ${project.description || ""}`.toLowerCase();

    let suggestions = generalTasks;

    if (
      /website|web development|homepage|webpage/.test(
        projectText
      )
    ) {
      suggestions = websiteTasks;
    } else if (
      /mobile|android|ios|mobile app/.test(
        projectText
      )
    ) {
      suggestions = mobileTasks;
    }

    return Response.json(
      {
        projectName: project.name,
        mode: "template_demo",
        message:
          "These suggestions use predefined templates, not a live AI model.",
        suggestions,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Task suggestions error:", error);

    return Response.json(
      { message: "Unable to generate suggestions." },
      { status: 500 }
    );
  }
}
