import { getProject, getProjects } from "@/lib/api";
import { generate, saveSetting } from "@/app/actions";
import { Dropdown } from "@/components/Dropdown";
import { ErrorMessage, ProjectNav } from "@/components/ProjectNav";
import { PlayerRegisterForm } from "@/components/PlayerRegisterForm";
import { PlayerRow } from "@/components/PlayerRow";
import {
  DEFAULT_MATCH_TYPE,
  DEFAULT_SET_COUNT,
  DEFAULT_TABLE_COUNT,
  MATCH_TYPE,
  MATCH_TYPES,
  MIN_TABLE_COUNT,
  SET_COUNTS,
} from "@/lib/constants";
import { PROJECT_TAB } from "@/lib/routes";
import { translate } from "@/lib/translate";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function ProjectPage({ params, searchParams }: Props) {
  const { id: projectId } = await params;
  const { error } = await searchParams;
  const [project, projects] = await Promise.all([getProject(projectId), getProjects()]);
  const otherProjects = projects.filter(
    (other) => other.id !== projectId && other.setting?.matchType !== MATCH_TYPE.double,
  );
  const setting = project.setting;
  const isDouble = setting?.matchType === MATCH_TYPE.double;
  const teamNames = [
    ...new Set(
      project.players.flatMap((player) =>
        [player.team, player.partnerTeam].flatMap((team) => (team ? [team.name] : [])),
      ),
    ),
  ].sort();

  return (
    <main className="container">
      <ProjectNav projectId={projectId} name={project.name} current={PROJECT_TAB.setting} />
      <ErrorMessage message={error} />

      <section className="card">
        <h2>{translate("project-setting.title")}</h2>
        <form
          key={`${setting?.tableCount}-${setting?.setCount}-${setting?.matchType}`}
          action={saveSetting.bind(null, projectId)}
          className="setting-form"
        >
          <div className="field">
            {translate("project-setting.match-type.label")}
            <Dropdown
              name="matchType"
              defaultValue={setting?.matchType ?? DEFAULT_MATCH_TYPE}
              options={MATCH_TYPES.map((matchType) => ({
                value: matchType,
                label: translate(`project-setting.match-type.${matchType}`),
              }))}
            />
          </div>
          <label>
            {translate("project-setting.table-count.label")}
            <input name="tableCount" type="number" min={MIN_TABLE_COUNT} defaultValue={setting?.tableCount ?? DEFAULT_TABLE_COUNT} required />
          </label>
          <div className="field">
            {translate("project-setting.set-count.label")}
            <Dropdown
              name="setCount"
              defaultValue={String(setting?.setCount ?? DEFAULT_SET_COUNT)}
              options={SET_COUNTS.map((setCount) => ({
                value: String(setCount),
                label: translate("project-setting.set-count.option", { setCount }),
              }))}
            />
          </div>
          <button type="submit">{translate("general.button.save")}</button>
        </form>
        {setting?.scheduledAt && <p className="muted">{translate("project-setting.reset.message")}</p>}
      </section>

      <section className="card">
        <h2>{translate("player-list.title", { count: project.players.length })}</h2>
        <PlayerRegisterForm
          projectId={projectId}
          teamNames={teamNames}
          otherProjects={otherProjects}
          isDouble={isDouble}
        />
        {project.players.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>{translate("player-list.header.no")}</th>
                <th className="left">{translate("player-list.header.team")}</th>
                <th>{translate("player-list.header.name")}</th>
                {isDouble && (
                  <>
                    <th className="left">{translate("player-list.header.partner-team")}</th>
                    <th>{translate("player-list.header.partner-name")}</th>
                  </>
                )}
                <th />
              </tr>
            </thead>
            <tbody>
              {project.players.map((player) => (
                <PlayerRow
                  key={`${player.id}-${player.withdrawn}-${player.name}-${player.team?.name ?? ""}-${player.partnerName ?? ""}-${player.partnerTeam?.name ?? ""}`}
                  projectId={projectId}
                  player={player}
                  teamNames={teamNames}
                  isDouble={isDouble}
                />
              ))}
            </tbody>
          </table>
        )}
        {project.players.some((player) => player.withdrawn) && (
          <p className="muted">{translate("player-list.withdraw.message")}</p>
        )}
      </section>

      {setting && (
        <section className="card">
          <h2>{translate("schedule.generate.title")}</h2>
          <form action={generate.bind(null, projectId)}>
            <button type="submit" className="primary">
              {setting.scheduledAt
                ? translate("schedule.generate.button.recreate")
                : translate("schedule.generate.button.create")}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
