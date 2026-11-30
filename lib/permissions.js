
export const ROLES = [
  "admin",
  "project_manager",
  "team_member",
];

export const PERMISSIONS = {
  "projects.view": [
    "admin",
    "project_manager",
    "team_member",
  ],

  "projects.create": [
    "admin",
    "project_manager",
  ],

  "projects.manage": [
    "admin",
    "project_manager",
  ],

  "ai.generate": [
    "admin",
    "project_manager",
  ],

  "tasks.assign": [
    "admin",
    "project_manager",
  ],

  "tasks.updateStatus": [
    "admin",
    "project_manager",
    "team_member",
  ],

  "projects.viewProgress": [
    "admin",
    "project_manager",
    "team_member",
  ],

  "users.manage": [
    "admin",
  ],
};

export function can(user, permission) {
  if (!user) return false;

  return (
    PERMISSIONS[permission]?.includes(user.role) ?? false
  );
}
