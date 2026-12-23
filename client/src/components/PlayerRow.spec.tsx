import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlayerRow } from "./PlayerRow";
import { translate } from "@/lib/translate";
import type { Player } from "@/lib/types";

jest.mock("@/app/actions", () => ({
  deletePlayer: jest.fn(),
  updatePlayer: jest.fn(),
  updateWithdrawn: jest.fn(),
}));

function createPlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: "player-1",
    code: "1",
    name: "山田",
    teamId: "team-1",
    partnerName: null,
    partnerTeamId: null,
    sortOrder: 0,
    withdrawn: false,
    team: { id: "team-1", name: "A高校" },
    partnerTeam: null,
    ...overrides,
  };
}

function renderRow(player: Player, isDouble = false) {
  return render(
    <table>
      <tbody>
        <PlayerRow projectId="project-1" player={player} teamNames={["A高校", "B高校"]} isDouble={isDouble} />
      </tbody>
    </table>,
  );
}

function saveButton() {
  return screen.getByRole("button", { name: translate("player-list.button.save") });
}

describe("PlayerRow", () => {
  it("shows the number and the saved name", () => {
    renderRow(createPlayer({ sortOrder: 2 }));

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByDisplayValue("山田")).toBeInTheDocument();
  });

  it("enables save only after the name changes", async () => {
    renderRow(createPlayer());
    expect(saveButton()).toBeDisabled();

    await userEvent.type(screen.getByDisplayValue("山田"), "太郎");

    expect(saveButton()).toBeEnabled();
  });

  it("enables save after the team changes", async () => {
    renderRow(createPlayer());

    await userEvent.click(screen.getByRole("button", { name: "B高校" }));

    expect(saveButton()).toBeEnabled();
  });

  it("disables save when the name is empty", async () => {
    renderRow(createPlayer());

    await userEvent.clear(screen.getByDisplayValue("山田"));

    expect(saveButton()).toBeDisabled();
  });

  it("disables save in doubles when the partner name is empty", async () => {
    renderRow(createPlayer({ partnerName: "佐藤" }), true);

    await userEvent.clear(screen.getByDisplayValue("佐藤"));

    expect(saveButton()).toBeDisabled();
  });

  it("shows the withdrawn state on the withdraw button", () => {
    renderRow(createPlayer({ withdrawn: true }));

    expect(screen.getByRole("button", { name: translate("player-list.button.withdrawn") })).toHaveClass("active");
  });
});
