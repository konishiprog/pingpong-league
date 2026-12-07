import { getProject } from "@/lib/api";
import { generate, saveSetting } from "@/app/actions";
import { ErrorMessage, ProjectNav } from "@/components/ProjectNav";
import { PlayerRegisterForm } from "@/components/PlayerRegisterForm";
import { PlayerRow } from "@/components/PlayerRow";
import {
  DEFAULT_SET_COUNT,
  DEFAULT_TABLE_COUNT,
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
  const project = await getProject(projectId);
  const setting = project.setting;
  const teamNames = [
    ...new Set(project.players.flatMap((player) => (player.team ? [player.team.name] : []))),
  ].sort();

  return (
    <main className="container">
      <ProjectNav projectId={projectId} name={project.name} current={PROJECT_TAB.setting} />
      <ErrorMessage message={error} />

      <section className="card">
        <h2>{translate("project-setting.title")}</h2>
        <form
          key={`${setting?.tableCount}-${setting?.setCount}`}
          action={saveSetting.bind(null, projectId)}
          className="setting-form"
        >
          <label>
            {translate("project-setting.table-count.label")}
            <input name="tableCount" type="number" min={MIN_TABLE_COUNT} defaultValue={setting?.tableCount ?? DEFAULT_TABLE_COUNT} required />
          </label>
          <label>
            {translate("project-setting.set-count.label")}
            <select name="setCount" defaultValue={setting?.setCount ?? DEFAULT_SET_COUNT}>
              {SET_COUNTS.map((setCount) => (
                <option key={setCount} value={setCount}>
                  {translate("project-setting.set-count.option", { setCount })}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">{translate("general.button.save")}</button>
        </form>
        {setting?.scheduledAt && <p className="muted">{translate("project-setting.reset.message")}</p>}
      </section>

      <section className="card">
        <h2>{translate("player-list.title", { count: project.players.length })}</h2>
        <PlayerRegisterForm projectId={projectId} teamNames={teamNames} />
        {project.players.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>{translate("player-list.header.no")}</th>
                <th className="left">{translate("player-list.header.team")}</th>
                <th>{translate("player-list.header.name")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {project.players.map((player) => (
                <PlayerRow
                  key={`${player.id}-${player.name}-${player.team?.name ?? ""}`}
                  projectId={projectId}
                  player={player}
                  teamNames={teamNames}
                />
              ))}
            </tbody>
          </table>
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
