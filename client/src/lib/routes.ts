export const HOME_PATH = "/";

export const PROJECT_TAB = {
  setting: "",
  schedule: "/schedule",
  standings: "/standings",
  league: "/league",
} as const;

export type ProjectTab = (typeof PROJECT_TAB)[keyof typeof PROJECT_TAB];

export function projectPath(
  projectId: string,
  tab: ProjectTab = PROJECT_TAB.setting,
) {
  return `/projects/${projectId}${tab}`;
}

export function printPath(projectId: string, sections: string[]) {
  const query = new URLSearchParams(sections.map((section) => ["section", section]));
  return `${projectPath(projectId)}/print?${query}`;
}
