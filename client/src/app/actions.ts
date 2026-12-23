"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { request } from "@/lib/api";
import type { MatchStatus } from "@/lib/constants";
import { HOME_PATH, PROJECT_TAB, projectPath } from "@/lib/routes";
import { translate } from "@/lib/translate";
import type { Project, ProjectDetail } from "@/lib/types";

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

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

function playerBody(formData: FormData) {
  return {
    name: text(formData, "name"),
    teamName: text(formData, "teamName"),
    partnerName: text(formData, "partnerName"),
    partnerTeamName: text(formData, "partnerTeamName"),
  };
}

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
        matchType: text(formData, "matchType"),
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
      body: playerBody(formData),
    }),
  );
  revalidatePath(path);
}

function selectedIds(formData: FormData, key: string) {
  return formData.getAll(key).map(String).filter(Boolean);
}

function singleBody(name: string, teamName: string) {
  return {
    name,
    teamName,
    partnerName: "",
    partnerTeamName: "",
  };
}

function registrations(projectId: string, formData: FormData) {
  const body = playerBody(formData);
  return [
    { projectIds: [projectId], body },
    {
      projectIds: selectedIds(formData, "projectIds"),
      body: singleBody(body.name, body.teamName),
    },
    {
      projectIds: selectedIds(formData, "partnerProjectIds"),
      body: singleBody(body.partnerName, body.partnerTeamName),
    },
  ].flatMap(({ projectIds, body }) =>
    projectIds.map((targetId) => ({ targetId, body })),
  );
}

export async function findDuplicatedProjectNames(
  projectId: string,
  formData: FormData,
) {
  const targets = registrations(projectId, formData);
  const projects = await send(projectPath(projectId), () =>
    Promise.all(
      targets.map(({ targetId }) =>
        request<ProjectDetail>(`/api/projects/${targetId}`),
      ),
    ),
  );
  const duplicatedNames = projects.flatMap((project, index) => {
    const { body } = targets[index];
    const names = [body.name, body.partnerName]
      .map((name) => name.trim())
      .filter(Boolean);
    return project.players.some((player) =>
      [player.name, player.partnerName].some((name) => name && names.includes(name)),
    )
      ? [project.name]
      : [];
  });
  return [...new Set(duplicatedNames)];
}

export async function addPlayer(projectId: string, formData: FormData) {
  const path = projectPath(projectId);
  for (const { targetId, body } of registrations(projectId, formData)) {
    await send(path, () =>
      request(`/api/projects/${targetId}/players`, {
        method: "POST",
        body,
      }),
    );
  }
  revalidatePath(path);
}

export async function updateWithdrawn(
  projectId: string,
  playerId: string,
  withdrawn: boolean,
) {
  const path = projectPath(projectId);
  await send(path, () =>
    request(`/api/players/${playerId}/withdrawn`, {
      method: "PUT",
      body: { withdrawn },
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

export async function saveForfeit(projectId: string, matchId: string) {
  const path = projectPath(projectId, PROJECT_TAB.schedule);
  await send(path, () =>
    request(`/api/matches/${matchId}/forfeit`, { method: "PUT" }),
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
