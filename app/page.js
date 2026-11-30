
import Link from "next/link";

const features = [
  {
    number: "01",
    title: "AI Task Generation",
    description:
      "Turn project descriptions into organized task suggestions using artificial intelligence.",
    icon: "✦",
  },
  {
    number: "02",
    title: "Project Management",
    description:
      "Create projects, organize responsibilities, and manage deadlines in one workspace.",
    icon: "▦",
  },
  {
    number: "03",
    title: "Team Collaboration",
    description:
      "Assign tasks to team members and keep everyone informed about their responsibilities.",
    icon: "◎",
  },
  {
    number: "04",
    title: "Role-Based Access",
    description:
      "Provide appropriate permissions for administrators, managers, and team members.",
    icon: "◇",
  },
];

const exampleTasks = [
  { title: "Design homepage UI", status: "Completed", color: "text-emerald-400" },
  { title: "Develop authentication", status: "In Progress", color: "text-amber-300" },
  { title: "Implement AI task generator", status: "Pending", color: "text-pink-300" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#100b12] text-white">
      {/* Navigation */}
      <header className="border-b border-white/10">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500 text-xl font-bold text-white">
              ✦
            </div>
            <span className="text-2xl font-bold tracking-tight">
              Task<span className="text-pink-400">Genie</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm text-gray-300 md:flex">
            <Link href="/" className="hover:text-pink-400">
              Home
            </Link>
            <Link href="#features" className="hover:text-pink-400">
              Features
            </Link>
            <Link href="#about" className="hover:text-pink-400">
              About
            </Link>
          </div>

          <Link
            href="/login"
            className="rounded-xl border border-pink-400/50 px-5 py-2.5 text-sm font-semibold text-pink-300 transition hover:bg-pink-400/10"
          >
            Login
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[550px] w-[750px] -translate-x-1/2 rounded-full bg-pink-700/15 blur-[130px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:py-32">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-pink-400/25 bg-pink-400/10 px-4 py-2 text-xs font-semibold tracking-wide text-pink-300">
              <span>✦</span> AI-POWERED PRODUCTIVITY
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
              Manage projects
              <br />
              <span className="text-pink-400">
                smarter with AI.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-gray-400">
              Simplify project planning, generate task suggestions
              with AI, collaborate with your team, and track
              progress — all in one powerful workspace.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="rounded-xl bg-pink-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-pink-500/20 transition hover:bg-pink-600"
              >
                Get Started →
              </Link>
              <Link
                href="#features"
                className="rounded-xl border border-white/20 px-7 py-3.5 font-semibold text-gray-200 transition hover:bg-white/5"
              >
                Explore Features
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-5 text-sm text-gray-400">
              <span>✓ Smart Planning</span>
              <span>✓ Team Collaboration</span>
              <span>✓ Secure Access</span>
            </div>
          </div>

          {/* Dashboard design preview */}
          <div className="rounded-2xl border border-pink-400/20 bg-[#21121e] p-3 shadow-2xl shadow-pink-900/20">
            <div className="rounded-xl border border-white/10 bg-[#160f17] p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">
                    TASKGENIE WORKSPACE
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">
                    Project Overview
                  </h2>
                </div>
                <div className="rounded-lg bg-pink-400/10 px-3 py-2 text-xs font-medium text-pink-300">
                  Demo Preview
                </div>
              </div>

              <div className="mt-7 grid grid-cols-3 gap-3">
                {[
                  ["12", "Total Tasks"],
                  ["5", "In Progress"],
                  ["7", "Completed"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                  >
                    <p className="text-2xl font-bold text-pink-300">
                      {value}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">Project Progress</h3>
                  <span className="text-sm text-pink-300">58%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[58%] rounded-full bg-pink-500" />
                </div>
              </div>

              <div className="mt-8">
                <h3 className="mb-4 font-semibold">Recent Tasks</h3>
                <div className="space-y-3">
                  {exampleTasks.map((task) => (
                    <div
                      key={task.title}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3"
                    >
                      <span className="text-sm text-gray-200">
                        {task.title}
                      </span>
                      <span className={`text-xs ${task.color}`}>
                        {task.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-white/10 bg-[#160e17] px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
              Powerful Features
            </p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              Everything your team needs
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-gray-400">
              One platform for intelligent project planning,
              task management, and teamwork.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div
                key={feature.number}
                className="rounded-2xl border border-white/10 bg-[#211520] p-7 transition hover:border-pink-400/40"
              >
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-pink-400/10 text-2xl text-pink-400">
                  {feature.icon}
                </div>
                <p className="mb-2 text-xs text-pink-400">
                  {feature.number}
                </p>
                <h3 className="mb-3 text-lg font-semibold">
                  {feature.title}
                </h3>
                <p className="text-sm leading-7 text-gray-400">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="px-6 py-24 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-pink-400">
          About TaskGenie
        </p>
        <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
          Less planning. More progress.
        </h2>
        <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-400">
          TaskGenie is designed for project managers, team members,
          and administrators who want a more organized approach to
          managing projects. AI-assisted task planning helps teams
          spend less time organizing work and more time completing it.
        </p>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-7">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <span className="font-semibold">
            Task<span className="text-pink-400">Genie</span>
          </span>
          <p className="text-sm text-gray-500">
            AI-Powered Project & Task Management System
          </p>
        </div>
      </footer>
    </main>
  );
}
