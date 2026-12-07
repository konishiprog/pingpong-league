export const HOME_PATH = "/";

export const PROJECT_TAB = {
  setting: "",
  schedule: "/schedule",
  standings: "/standings",
  league: "/league",
} as const;

export type ProjectTab = (typeof PROJECT_TAB)[keyof typeof PROJECT_TAB];

export const projectPath = (
  projectId: string,
  tab: ProjectTab = PROJECT_TAB.setting,
) => `/projects/${projectId}${tab}`;
