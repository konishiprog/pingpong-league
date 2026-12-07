"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { request } from "@/lib/api";
import type { MatchStatus } from "@/lib/constants";
import { HOME_PATH, PROJECT_TAB, projectPath } from "@/lib/routes";
import { translate } from "@/lib/translate";
import type { Project } from "@/lib/types";

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

async function send<T>(path: string, call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    fail(
      path,
      error instanceof Error
        ? error.message
        : translate("general.error.server"),
    );
  }
}

const text = (formData: FormData, key: string) =>
  String(formData.get(key) ?? "");

export async function createProject(formData: FormData) {
  const project = await send(HOME_PATH, () =>
    request<Project>("/api/projects", {
      method: "POST",
      body: { name: text(formData, "name") },
    }),
  );
  redirect(projectPath(project.id));
}

export async function renameProject(projectId: string, formData: FormData) {
  await send(HOME_PATH, () =>
    request(`/api/projects/${projectId}`, {
      method: "PUT",
      body: { name: text(formData, "name") },
    }),
  );
  revalidatePath(HOME_PATH);
}

export async function deleteProject(projectId: string) {
  await send(HOME_PATH, () =>
    request(`/api/projects/${projectId}`, { method: "DELETE" }),
  );
  revalidatePath(HOME_PATH);
}

export async function saveSetting(projectId: string, formData: FormData) {
  const path = projectPath(projectId);
  await send(path, () =>
    request(`/api/projects/${projectId}/setting`, {
      method: "PUT",
      body: {
        tableCount: text(formData, "tableCount"),
        setCount: text(formData, "setCount"),
      },
    }),
  );
  revalidatePath(path);
}

export async function updatePlayer(
  projectId: string,
  playerId: string,
  formData: FormData,
) {
  const path = projectPath(projectId);
  await send(path, () =>
    request(`/api/players/${playerId}`, {
      method: "PUT",
      body: {
        name: text(formData, "name"),
        teamName: text(formData, "teamName"),
      },
    }),
  );
  revalidatePath(path);
}

export async function addPlayer(projectId: string, formData: FormData) {
  const path = projectPath(projectId);
  await send(path, () =>
    request(`/api/projects/${projectId}/players`, {
      method: "POST",
      body: {
        name: text(formData, "name"),
        teamName: text(formData, "teamName"),
      },
    }),
  );
  revalidatePath(path);
}

export async function deletePlayer(projectId: string, playerId: string) {
  const path = projectPath(projectId);
  await send(path, () =>
    request(`/api/players/${playerId}`, { method: "DELETE" }),
  );
  revalidatePath(path);
}

export async function generate(projectId: string) {
  await send(projectPath(projectId), () =>
    request(`/api/projects/${projectId}/schedule`, { method: "POST" }),
  );
  redirect(projectPath(projectId, PROJECT_TAB.schedule));
}

export async function saveScore(
  projectId: string,
  matchId: string,
  formData: FormData,
) {
  const path = projectPath(projectId, PROJECT_TAB.schedule);
  await send(path, () =>
    request(`/api/matches/${matchId}/score`, {
      method: "PUT",
      body: {
        score1: text(formData, "score1"),
        score2: text(formData, "score2"),
      },
    }),
  );
  revalidatePath(path);
}

export async function updateMatchStatus(
  projectId: string,
  matchId: string,
  status: MatchStatus,
) {
  const path = projectPath(projectId, PROJECT_TAB.schedule);
  await send(path, () =>
    request(`/api/matches/${matchId}/status`, {
      method: "PUT",
      body: { status },
    }),
  );
  revalidatePath(path);
}
