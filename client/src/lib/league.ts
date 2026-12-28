import { MATCH_STATUS } from "./constants";
import { translate } from "./translate";
import type { Match } from "./types";

export function leagueResult(matches: Match[], rowId: string, colId: string) {
  const match = matches.find(
    (candidate) =>
      (candidate.player1Id === rowId && candidate.player2Id === colId) ||
      (candidate.player1Id === colId && candidate.player2Id === rowId),
  );
  if (match && (match.forfeit1 || match.forfeit2) && match.status === MATCH_STATUS.finished) {
    const isForfeitLoss = match.player1Id === rowId ? match.forfeit1 : match.forfeit2;
    return isForfeitLoss
      ? { text: translate("league.result.forfeit-lose"), className: "lose" }
      : { text: translate("league.result.forfeit-win"), className: "win" };
  }
  if (!match || match.score1 === null || match.score2 === null) return { text: "", className: "none" };
  const [mine, theirs] = match.player1Id === rowId ? [match.score1, match.score2] : [match.score2, match.score1];
  return mine > theirs
    ? { text: translate("league.result.win", { mine, theirs }), className: "win" }
    : { text: translate("league.result.lose", { mine, theirs }), className: "lose" };
}
