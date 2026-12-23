import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addPlayer,
  createProject,
  findDuplicatedProjectNames,
  saveScore,
  updateMatchStatus,
} from "./actions";
import { request } from "@/lib/api";
import { MATCH_STATUS } from "@/lib/constants";
import { PROJECT_TAB, projectPath } from "@/lib/routes";

jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));
jest.mock("@/lib/api", () => ({ request: jest.fn() }));

const PROJECT_ID = "project-1";

function createFormData(values: Record<string, string | string[]>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    for (const item of [value].flat()) formData.append(key, item);
  }
  return formData;
}

function requestedPaths() {
  return (request as jest.Mock).mock.calls.map(([path]) => path);
}

describe("actions", () => {
  beforeEach(() => {
    (request as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("createProject", () => {
    it("creates a project and moves to its page", async () => {
      (request as jest.Mock).mockResolvedValue({ id: PROJECT_ID });

      await expect(createProject(createFormData({ name: "春季大会" }))).rejects.toThrow(
        `redirect:${projectPath(PROJECT_ID)}`,
      );
      expect(request).toHaveBeenCalledWith("/api/projects", { method: "POST", body: { name: "春季大会" } });
    });

    it("goes back with the error message when the request fails", async () => {
      (request as jest.Mock).mockRejectedValue(new Error("同じ名前のプロジェクトがすでにあります"));

      await expect(createProject(createFormData({ name: "春季大会" }))).rejects.toThrow("redirect:/");
      expect(redirect).toHaveBeenCalledWith(`/?error=${encodeURIComponent("同じ名前のプロジェクトがすでにあります")}`);
    });
  });

  describe("addPlayer", () => {
    it("registers the player in the project", async () => {
      await addPlayer(PROJECT_ID, createFormData({ name: "山田", teamName: "A高校" }));

      expect(request).toHaveBeenCalledWith(`/api/projects/${PROJECT_ID}/players`, {
        method: "POST",
        body: { name: "山田", teamName: "A高校", partnerName: "", partnerTeamName: "" },
      });
      expect(revalidatePath).toHaveBeenCalledWith(projectPath(PROJECT_ID));
    });

    it("registers each pair member as a single player in the other projects", async () => {
      await addPlayer(
        PROJECT_ID,
        createFormData({
          name: "山田",
          teamName: "A高校",
          partnerName: "佐藤",
          partnerTeamName: "B高校",
          projectIds: ["project-2"],
          partnerProjectIds: ["project-3"],
        }),
      );

      expect(requestedPaths()).toEqual([
        `/api/projects/${PROJECT_ID}/players`,
        "/api/projects/project-2/players",
        "/api/projects/project-3/players",
      ]);
      expect((request as jest.Mock).mock.calls[1][1].body).toEqual({
        name: "山田",
        teamName: "A高校",
        partnerName: "",
        partnerTeamName: "",
      });
      expect((request as jest.Mock).mock.calls[2][1].body).toEqual({
        name: "佐藤",
        teamName: "B高校",
        partnerName: "",
        partnerTeamName: "",
      });
    });
  });

  describe("findDuplicatedProjectNames", () => {
    it("returns the projects where the name is already registered", async () => {
      (request as jest.Mock).mockImplementation((path: string) =>
        Promise.resolve(
          path === `/api/projects/${PROJECT_ID}`
            ? { name: "大会1", players: [{ name: "山田", partnerName: null }] }
            : { name: "大会2", players: [{ name: "鈴木", partnerName: null }] },
        ),
      );

      const projectNames = await findDuplicatedProjectNames(
        PROJECT_ID,
        createFormData({ name: " 山田 ", teamName: "", projectIds: ["project-2"] }),
      );

      expect(projectNames).toEqual(["大会1"]);
    });

    it("finds a name registered as a partner", async () => {
      (request as jest.Mock).mockResolvedValue({ name: "大会1", players: [{ name: "鈴木", partnerName: "山田" }] });

      expect(await findDuplicatedProjectNames(PROJECT_ID, createFormData({ name: "山田" }))).toEqual(["大会1"]);
    });
  });

  describe("schedule", () => {
    it("saves the score and refreshes the schedule page", async () => {
      await saveScore(PROJECT_ID, "match-1", createFormData({ score1: "2", score2: "1" }));

      expect(request).toHaveBeenCalledWith("/api/matches/match-1/score", {
        method: "PUT",
        body: { score1: "2", score2: "1" },
      });
      expect(revalidatePath).toHaveBeenCalledWith(projectPath(PROJECT_ID, PROJECT_TAB.schedule));
    });

    it("goes back to the schedule page with the error when the status cannot change", async () => {
      (request as jest.Mock).mockRejectedValue(new Error("空いている台がありません"));

      await expect(updateMatchStatus(PROJECT_ID, "match-1", MATCH_STATUS.playing)).rejects.toThrow("redirect:");
      expect(redirect).toHaveBeenCalledWith(
        `${projectPath(PROJECT_ID, PROJECT_TAB.schedule)}?error=${encodeURIComponent("空いている台がありません")}`,
      );
    });
  });
});
