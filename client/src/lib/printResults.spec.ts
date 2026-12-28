import { MATCH_STATUS } from "./constants";
import { createResultsPdf, leagueScale, PRINT_SECTION, PRINT_SECTIONS, printFileName } from "./printResults";
import { translate } from "./translate";
import type { Match, Player, PrintData, StandingRow } from "./types";

function createPlayers(count: number) {
  return Array.from(
    { length: count },
    (_, index) => ({ id: `player-${index}`, code: String(index + 1), name: `選手${index + 1}` }) as Player,
  );
}

function createData(playerCount: number, match: Partial<Match> = {}): PrintData {
  const players = createPlayers(playerCount);
  return {
    project: { id: "project-1", name: "大会", createdAt: "", setting: null, players },
    standings: players.map(
      (player, index) => ({ id: player.id, code: player.code, name: player.name, rank: index + 1 }) as StandingRow,
    ),
    rounds: [
      {
        id: "round-1",
        roundNo: 1,
        rests: [],
        matches: [
          {
            id: "match-1",
            tableNo: 1,
            player1Id: players[0].id,
            player2Id: players[1].id,
            player1: players[0],
            player2: players[1],
            score1: 2,
            score2: 1,
            forfeit1: false,
            forfeit2: false,
            status: MATCH_STATUS.finished,
            ...match,
          } as Match,
        ],
      },
    ],
  };
}

function printed(data: PrintData, section: (typeof PRINT_SECTIONS)[number]) {
  return JSON.stringify(createResultsPdf(data, [section]).content);
}

describe("printResults", () => {
  it("starts each section on a new page and prints the league sideways", () => {
    const definition = createResultsPdf(createData(2), PRINT_SECTIONS);

    expect(definition.pageOrientation).toBe("portrait");
    expect(definition.content).toMatchObject([
      {},
      { pageBreak: "before", pageOrientation: "landscape" },
      { pageBreak: "before", pageOrientation: "portrait" },
    ]);
  });

  it("prints finished scores", () => {
    expect(printed(createData(2), PRINT_SECTION.schedule)).toContain("2 - 1");
  });

  it("prints forfeits", () => {
    const data = createData(2, { score1: null, score2: null, forfeit1: true });

    expect(printed(data, PRINT_SECTION.schedule)).toContain("不戦敗 - 不戦勝");
  });

  it("leaves out matches that are not finished", () => {
    const data = createData(2, { status: MATCH_STATUS.playing });

    expect(printed(data, PRINT_SECTION.schedule)).toContain(translate("print.schedule.empty"));
  });

  it("shrinks the league only when it does not fit on a page", () => {
    function scaleOf(playerCount: number) {
      return leagueScale(createPlayers(playerCount).map((player) => player.name));
    }

    expect(scaleOf(6)).toBe(1);
    expect(scaleOf(13)).toBeLessThan(1);
    expect(scaleOf(30)).toBeLessThan(scaleOf(13));
  });

  it("names the file after the project and the printed sections", () => {
    expect(printFileName("12/26リーグ戦", [PRINT_SECTION.standings, PRINT_SECTION.league])).toBe(
      "12-26リーグ戦_順位表_リーグ表",
    );
  });
});
