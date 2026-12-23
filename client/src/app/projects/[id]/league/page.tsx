import { getProject, getSchedule, getStandings } from "@/lib/api";
import { ProjectNav } from "@/components/ProjectNav";
import { MATCH_STATUS } from "@/lib/constants";
import { playerLabel } from "@/lib/player";
import { PROJECT_TAB } from "@/lib/routes";
import { translate } from "@/lib/translate";

export const dynamic = "force-dynamic";

export default async function LeaguePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = await params;
  const project = await getProject(projectId);
  const matches = (await getSchedule(projectId)).flatMap((round) => round.matches);
  const standings = await getStandings(projectId);
  const standingById = new Map(standings.map((standing) => [standing.id, standing]));

  const cell = (rowId: string, colId: string) => {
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
  };

  return (
    <main className="container wide">
      <ProjectNav projectId={projectId} name={project.name} current={PROJECT_TAB.league} />
      <div className="scroll">
        <table className="table league">
          <thead>
            <tr>
              <th className="left">{translate("result.header.player")}</th>
              {project.players.map((player) => <th key={player.id} className="opponent">{player.code}</th>)}
              <th>{translate("result.header.wins")}</th>
              <th>{translate("result.header.losses")}</th>
              <th>{translate("result.header.forfeit-wins")}</th>
              <th>{translate("result.header.forfeit-losses")}</th>
              <th>{translate("result.header.points")}</th>
              <th>{translate("result.header.rank")}</th>
            </tr>
          </thead>
          <tbody>
            {project.players.map((row) => {
              const standing = standingById.get(row.id)!;
              return (
                <tr key={row.id}>
                  <th className="left"><span className="code">{row.code}</span> {playerLabel(row)}</th>
                  {project.players.map((col) => {
                    if (col.id === row.id) return <td key={col.id} className="self" />;
                    const result = cell(row.id, col.id);
                    return <td key={col.id} className={result.className}>{result.text}</td>;
                  })}
                  <td>{standing.wins}</td><td>{standing.losses}</td><td>{standing.forfeitWins}</td><td>{standing.forfeitLosses}</td><td className="points">{standing.points}</td><td className="rank">{standing.rank}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">{translate("league.legend")}</p>
    </main>
  );
}
