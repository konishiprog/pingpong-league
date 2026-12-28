import type { Content, CustomTableLayout, TableCell, TDocumentDefinitions } from "pdfmake/interfaces";
import { MATCH_STATUS } from "./constants";
import { leagueResult } from "./league";
import { playerLabel } from "./player";
import { translate } from "./translate";
import type { Match, PrintData } from "./types";

export const PRINT_SECTION = {
  standings: "standings",
  league: "league",
  schedule: "schedule",
} as const;
export type PrintSection = (typeof PRINT_SECTION)[keyof typeof PRINT_SECTION];
export const PRINT_SECTIONS = Object.values(PRINT_SECTION);

export const PRINT_FONT = "NotoSansJP";

const HEADER_COLOR = "#d8d8d8";
const SELF_COLOR = "#eeeeee";
const LEAGUE = {
  fontSize: 7,
  lineHeight: 11,
  nameWidth: 110,
  opponentWidth: 32,
  statWidths: [16, 16, 24, 24, 20, 20],
  paddingX: 4,
  paddingY: 2,
  pageWidth: 780,
  pageHeight: 460,
};

const tableLayout: CustomTableLayout = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => "black",
  vLineColor: () => "black",
};

function headerCell(text: string, alignment: "left" | "center" = "center"): TableCell {
  return { text, alignment, bold: true, fillColor: HEADER_COLOR };
}

function centerCell(text: string | number): TableCell {
  return { text: String(text), alignment: "center" };
}

function sectionTitle({ project }: PrintData, section: PrintSection): Content {
  return {
    columns: [
      { text: project.name, style: "project" },
      { text: translate(`print.section.${section}`), style: "title" },
    ],
    margin: [0, 0, 0, 10],
  };
}

function standingsContent({ standings }: PrintData): Content[] {
  return [
    {
      layout: tableLayout,
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [24, "*", 70, 26, 26, 22, 22, 32, 32, 24, 24, 26, 26],
        body: [
          [
            headerCell(translate("result.header.rank")),
            headerCell(translate("result.header.player"), "left"),
            headerCell(translate("result.header.team"), "left"),
            headerCell(translate("result.header.points")),
            headerCell(translate("result.header.played")),
            headerCell(translate("result.header.wins")),
            headerCell(translate("result.header.losses")),
            headerCell(translate("result.header.forfeit-wins")),
            headerCell(translate("result.header.forfeit-losses")),
            headerCell(translate("result.header.games-for")),
            headerCell(translate("result.header.games-against")),
            headerCell(translate("result.header.diff")),
            headerCell(translate("result.header.remaining")),
          ],
          ...standings.map((row) => [
            centerCell(row.rank),
            `${row.code} ${row.name}`,
            row.teamName ?? translate("standings.no-team"),
            centerCell(row.points),
            centerCell(row.played),
            centerCell(row.wins),
            centerCell(row.losses),
            centerCell(row.forfeitWins),
            centerCell(row.forfeitLosses),
            centerCell(row.gamesFor),
            centerCell(row.gamesAgainst),
            centerCell(row.diff > 0 ? `+${row.diff}` : row.diff),
            centerCell(row.scheduled - row.played),
          ]),
        ],
      },
    },
    { text: translate("standings.rule"), style: "note" },
  ];
}

export function leagueScale(names: string[]) {
  const columnWidths = [LEAGUE.nameWidth, ...names.map(() => LEAGUE.opponentWidth), ...LEAGUE.statWidths];
  const width = columnWidths.reduce((total, columnWidth) => total + columnWidth + LEAGUE.paddingX * 2 + 1, 0);
  const height = ["", ...names].reduce((total, name) => {
    const lineCount = Math.max(1, Math.ceil((name.length * LEAGUE.fontSize) / LEAGUE.nameWidth));
    return total + lineCount * LEAGUE.lineHeight + LEAGUE.paddingY * 2 + 1;
  }, 0);
  return Math.min(1, LEAGUE.pageWidth / width, LEAGUE.pageHeight / height);
}

function leagueContent({ project, rounds, standings }: PrintData): Content[] {
  const { players } = project;
  const matches = rounds.flatMap((round) => round.matches);
  const standingById = new Map(standings.map((standing) => [standing.id, standing]));
  const names = players.map((player) => `${player.code} ${playerLabel(player)}`);
  const scale = leagueScale(names);

  return [
    {
      layout: {
        ...tableLayout,
        paddingLeft: () => LEAGUE.paddingX * scale,
        paddingRight: () => LEAGUE.paddingX * scale,
        paddingTop: () => LEAGUE.paddingY * scale,
        paddingBottom: () => LEAGUE.paddingY * scale,
      },
      fontSize: LEAGUE.fontSize * scale,
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: [
          LEAGUE.nameWidth * scale,
          ...players.map(() => "*"),
          ...LEAGUE.statWidths.map((statWidth) => statWidth * scale),
        ],
        body: [
          [
            headerCell(translate("result.header.player"), "left"),
            ...players.map((player) => headerCell(player.code)),
            headerCell(translate("result.header.wins")),
            headerCell(translate("result.header.losses")),
            headerCell(translate("result.header.forfeit-wins")),
            headerCell(translate("result.header.forfeit-losses")),
            headerCell(translate("result.header.points")),
            headerCell(translate("result.header.rank")),
          ],
          ...players.map((row, index) => {
            const standing = standingById.get(row.id)!;
            return [
              names[index],
              ...players.map((col) =>
                col.id === row.id
                  ? { text: "", fillColor: SELF_COLOR }
                  : centerCell(leagueResult(matches, row.id, col.id).text),
              ),
              centerCell(standing.wins),
              centerCell(standing.losses),
              centerCell(standing.forfeitWins),
              centerCell(standing.forfeitLosses),
              centerCell(standing.points),
              centerCell(standing.rank),
            ];
          }),
        ],
      },
    },
    { text: translate("league.legend"), style: "note" },
  ];
}

function matchResult(match: Match) {
  if (match.forfeit1 || match.forfeit2) {
    return [match.forfeit1, match.forfeit2]
      .map((isForfeitLoss) => translate(isForfeitLoss ? "schedule.forfeit.lose" : "schedule.forfeit.win"))
      .join(" - ");
  }
  return `${match.score1} - ${match.score2}`;
}

function winners(match: Match) {
  if (match.forfeit1 || match.forfeit2) return [!match.forfeit1, !match.forfeit2];
  const score1 = match.score1 ?? 0;
  const score2 = match.score2 ?? 0;
  return [score1 > score2, score2 > score1];
}

function scheduleContent({ rounds }: PrintData): Content[] {
  const finishedRounds = rounds
    .map((round) => ({
      ...round,
      matches: round.matches.filter((match) => match.status === MATCH_STATUS.finished),
    }))
    .filter((round) => round.matches.length > 0);
  if (finishedRounds.length === 0) return [{ text: translate("print.schedule.empty") }];

  return finishedRounds.map((round) => ({
    layout: tableLayout,
    margin: [0, 0, 0, 10],
    table: {
      headerRows: 1,
      keepWithHeaderRows: 1,
      dontBreakRows: true,
      widths: [44, "*", 90, "*"],
      body: [
        [
          {
            text: translate("schedule.round.title", { roundNo: round.roundNo }),
            bold: true,
            fillColor: HEADER_COLOR,
            colSpan: 4,
          },
          "",
          "",
          "",
        ],
        ...round.matches.map((match) => {
          const [isWinner1, isWinner2] = winners(match);
          return [
            centerCell(translate("schedule.table-no", { tableNo: match.tableNo })),
            { text: playerLabel(match.player1), alignment: "right" as const, bold: isWinner1 },
            centerCell(matchResult(match)),
            { text: playerLabel(match.player2), bold: isWinner2 },
          ];
        }),
      ],
    },
  }));
}

const sectionContents: Record<PrintSection, (data: PrintData) => Content[]> = {
  [PRINT_SECTION.standings]: standingsContent,
  [PRINT_SECTION.league]: leagueContent,
  [PRINT_SECTION.schedule]: scheduleContent,
};

export function printFileName(projectName: string, sections: PrintSection[]) {
  return [projectName, ...sections.map((section) => translate(`print.section.${section}`))]
    .join("_")
    .replace(/[\\/:*?"<>|]/g, "-");
}

export function createResultsPdf(data: PrintData, sections: PrintSection[]): TDocumentDefinitions {
  function orientationOf(section: PrintSection) {
    return section === PRINT_SECTION.league ? "landscape" : "portrait";
  }

  return {
    pageSize: "A4",
    pageOrientation: orientationOf(sections[0]),
    pageMargins: [30, 30, 30, 36],
    info: { title: printFileName(data.project.name, sections) },
    content: sections.map((section, index) => ({
      stack: [sectionTitle(data, section), ...sectionContents[section](data)],
      ...(index > 0 && { pageBreak: "before" as const, pageOrientation: orientationOf(section) }),
    })),
    footer: (currentPage, pageCount) => ({
      text: `${currentPage} / ${pageCount}`,
      alignment: "center",
      margin: [0, 10, 0, 0],
    }),
    defaultStyle: { font: PRINT_FONT, fontSize: 9 },
    styles: {
      project: { fontSize: 14, bold: true },
      title: { fontSize: 12, alignment: "right" },
      note: { fontSize: 8, margin: [0, 6, 0, 0] },
    },
  };
}
