import { playerLabel, playerLabels } from "./player";
import type { Player } from "./types";

function createPlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: "player-1",
    code: "1",
    name: "山田",
    teamId: null,
    partnerName: null,
    partnerTeamId: null,
    sortOrder: 0,
    withdrawn: false,
    team: null,
    partnerTeam: null,
    ...overrides,
  };
}

describe("player", () => {
  it("shows only the name without a team", () => {
    expect(playerLabels(createPlayer())).toEqual(["山田"]);
  });

  it("adds the team name", () => {
    expect(playerLabels(createPlayer({ team: { id: "team-1", name: "A高校" } }))).toEqual(["山田(A高校)"]);
  });

  it("lists each pair member with their own team", () => {
    const player = createPlayer({
      team: { id: "team-1", name: "A高校" },
      partnerName: "佐藤",
      partnerTeam: { id: "team-2", name: "B高校" },
    });

    expect(playerLabels(player)).toEqual(["山田(A高校)", "佐藤(B高校)"]);
    expect(playerLabel(player)).toBe("山田(A高校)・佐藤(B高校)");
  });
});
