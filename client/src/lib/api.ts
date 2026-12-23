import { notFound } from "next/navigation";
import { translate } from "./translate";
import type { ProjectDetail, ProjectSummary, Round, StandingRow } from "./types";

const DEFAULT_API_URL = "http://localhost:4000";
const HTTP_NOT_FOUND = 404;

const apiUrl = process.env.API_URL ?? DEFAULT_API_URL;

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${apiUrl}${path}`, {
    method: init?.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!res.ok) throw new ApiError(res.status, data?.message ?? translate("general.error.server"));
  return data as T;
}

export async function getProject(projectId: string) {
  try {
    return await request<ProjectDetail>(`/api/projects/${projectId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === HTTP_NOT_FOUND) notFound();
    throw error;
  }
}

export function getProjects() {
  return request<ProjectSummary[]>("/api/projects");
}

export function getSchedule(projectId: string) {
  return request<Round[]>(`/api/projects/${projectId}/schedule`);
}

export function getStandings(projectId: string) {
  return request<StandingRow[]>(`/api/projects/${projectId}/standings`);
}
