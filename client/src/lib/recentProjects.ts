const STORAGE_KEY = "recentProjectIds";

export const RECENT_PROJECT_COUNT = 3;

export function getRecentProjectIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const ids = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(ids) ? [...new Set(ids.map(String))] : [];
  } catch {
    return [];
  }
}

export function saveRecentProjectIds(projectIds: string[]) {
  if (projectIds.length === 0) return;
  const ids = [...new Set([...projectIds, ...getRecentProjectIds()])];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}
