import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlayerRegisterForm } from "./PlayerRegisterForm";
import { addPlayer, findDuplicatedProjectNames } from "@/app/actions";
import { getRecentProjectIds } from "@/lib/recentProjects";
import { translate } from "@/lib/translate";
import type { Project } from "@/lib/types";

jest.mock("@/app/actions", () => ({
  addPlayer: jest.fn(),
  findDuplicatedProjectNames: jest.fn(),
}));

const PROJECT_ID = "project-1";
const OTHER_PROJECTS: Project[] = [
  { id: "project-2", name: "大会2", createdAt: "2026-12-01T00:00:00.000Z", setting: null },
];

function renderForm({ isDouble = false, otherProjects = [] as Project[] } = {}) {
  return render(
    <PlayerRegisterForm
      projectId={PROJECT_ID}
      teamNames={["A高校", "B高校"]}
      otherProjects={otherProjects}
      isDouble={isDouble}
    />,
  );
}

function nameInputs() {
  return screen.queryAllByLabelText(translate("player-list.header.name"));
}

async function goNameStep() {
  await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.next") }));
}

function submittedFormData() {
  return (addPlayer as jest.Mock).mock.calls[0][1] as FormData;
}

describe("PlayerRegisterForm", () => {
  beforeEach(() => {
    localStorage.clear();
    (addPlayer as jest.Mock).mockResolvedValue(undefined);
    (findDuplicatedProjectNames as jest.Mock).mockResolvedValue([]);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("asks for the team first and the name after next", async () => {
    renderForm();
    expect(nameInputs()).toHaveLength(0);

    await goNameStep();

    expect(nameInputs()).toHaveLength(1);
    expect(screen.getByRole("button", { name: translate("player-list.button.save") })).toBeDisabled();
  });

  it("registers a player with the selected team", async () => {
    renderForm();
    await userEvent.click(screen.getByRole("button", { name: "A高校" }));
    await goNameStep();

    await userEvent.type(nameInputs()[0], "山田");
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.save") }));

    await waitFor(() => expect(addPlayer).toHaveBeenCalled());
    expect((addPlayer as jest.Mock).mock.calls[0][0]).toBe(PROJECT_ID);
    expect(submittedFormData().get("name")).toBe("山田");
    expect(submittedFormData().get("teamName")).toBe("A高校");
    await waitFor(() => expect(screen.getByRole("button", { name: translate("player-list.button.next") })).toBeInTheDocument());
  });

  it("does not register when the duplicate confirmation is cancelled", async () => {
    (findDuplicatedProjectNames as jest.Mock).mockResolvedValue(["大会1"]);
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(false);
    renderForm();
    await goNameStep();

    await userEvent.type(nameInputs()[0], "山田");
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.save") }));

    await waitFor(() =>
      expect(confirm).toHaveBeenCalledWith(
        translate("player-list.name.confirm-duplicated", { name: "山田", projectNames: "大会1" }),
      ),
    );
    expect(addPlayer).not.toHaveBeenCalled();
  });

  it("saves the projects also registered to as recent", async () => {
    renderForm({ otherProjects: OTHER_PROJECTS });
    await goNameStep();

    await userEvent.type(nameInputs()[0], "山田");
    await userEvent.click(screen.getByRole("checkbox", { name: "大会2" }));
    await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.save") }));

    await waitFor(() => expect(addPlayer).toHaveBeenCalled());
    expect(submittedFormData().getAll("projectIds")).toEqual(["project-2"]);
    await waitFor(() => expect(getRecentProjectIds()).toEqual(["project-2"]));
  });

  describe("doubles", () => {
    it("preselects the first player's team for the partner", async () => {
      const { container } = renderForm({ isDouble: true });
      await userEvent.click(screen.getByRole("button", { name: "B高校" }));

      await goNameStep();

      const teamLabels = [...container.querySelectorAll(".team-select summary")].map((summary) => summary.textContent);
      expect(teamLabels).toEqual(["B高校", "B高校"]);
    });

    it("needs both names before saving", async () => {
      renderForm({ isDouble: true });
      await goNameStep();
      const saveButton = screen.getByRole("button", { name: translate("player-list.button.save") });

      await userEvent.type(nameInputs()[0], "山田");
      expect(saveButton).toBeDisabled();
      await userEvent.type(nameInputs()[1], "佐藤");

      expect(saveButton).toBeEnabled();
    });

    it("registers the pair with each team", async () => {
      renderForm({ isDouble: true });
      await userEvent.click(screen.getByRole("button", { name: "A高校" }));
      await goNameStep();

      await userEvent.type(nameInputs()[0], "山田");
      await userEvent.type(nameInputs()[1], "佐藤");
      await userEvent.click(screen.getByRole("button", { name: translate("player-list.button.save") }));

      await waitFor(() => expect(addPlayer).toHaveBeenCalled());
      expect(submittedFormData().get("partnerName")).toBe("佐藤");
      expect(submittedFormData().get("partnerTeamName")).toBe("A高校");
    });
  });
});
