import { getProject, getStandings } from "@/lib/api";
import { ProjectNav } from "@/components/ProjectNav";
import { MEDAL_RANK_COUNT } from "@/lib/constants";
import { PROJECT_TAB } from "@/lib/routes";
import { translate } from "@/lib/translate";

export const dynamic = "force-dynamic";

export default async function StandingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = await params;
  const project = await getProject(projectId);
  const rows = await getStandings(projectId);

  return (
    <main className="container">
      <ProjectNav projectId={projectId} name={project.name} current={PROJECT_TAB.standings} />
      <table className="table standings">
        <thead>
          <tr>
            <th>{translate("result.header.rank")}</th>
            <th className="left">{translate("result.header.player")}</th>
            <th className="left">{translate("result.header.team")}</th>
            <th>{translate("result.header.points")}</th>
            <th>{translate("result.header.played")}</th>
            <th>{translate("result.header.wins")}</th>
            <th>{translate("result.header.losses")}</th>
            <th>{translate("result.header.forfeit-wins")}</th>
            <th>{translate("result.header.forfeit-losses")}</th>
            <th>{translate("result.header.games-for")}</th>
            <th>{translate("result.header.games-against")}</th>
            <th>{translate("result.header.diff")}</th>
            <th>{translate("result.header.remaining")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.rank <= MEDAL_RANK_COUNT ? `top top${row.rank}` : ""}>
              <td className="rank">{row.rank}</td>
              <td className="left"><span className="code">{row.code}</span> {row.name}</td>
              <td className="left muted">{row.teamName ?? translate("standings.no-team")}</td>
              <td className="points">{row.points}</td>
              <td>{row.played}</td>
              <td>{row.wins}</td>
              <td>{row.losses}</td>
              <td>{row.forfeitWins}</td>
              <td>{row.forfeitLosses}</td>
              <td>{row.gamesFor}</td>
              <td>{row.gamesAgainst}</td>
              <td>{row.diff > 0 ? `+${row.diff}` : row.diff}</td>
              <td className="muted">{row.scheduled - row.played}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">{translate("standings.rule")}</p>
    </main>
  );
}
