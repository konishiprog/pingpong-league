import Link from "next/link";
import { getProject, getSchedule } from "@/lib/api";
import { saveScore, updateMatchStatus } from "@/app/actions";
import { ConfirmForm } from "@/components/ConfirmForm";
import { ErrorMessage, ProjectNav } from "@/components/ProjectNav";
import {
  DEFAULT_SET_COUNT,
  MATCH_STATUS,
  MATCH_STATUSES,
  MIN_SCORE,
  setsToWin,
} from "@/lib/constants";
import { PROJECT_TAB, projectPath } from "@/lib/routes";
import { translate } from "@/lib/translate";
import { playerLabel } from "@/lib/player";
import type { Match } from "@/lib/types";

export const dynamic = "force-dynamic";

const SCHEDULE_VIEW = { upcoming: "upcoming", finished: "finished" } as const;
type ScheduleView = (typeof SCHEDULE_VIEW)[keyof typeof SCHEDULE_VIEW];

const isFinished = (match: Match) => match.status === MATCH_STATUS.finished;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; view?: string }>;
};

export default async function SchedulePage({ params, searchParams }: Props) {
  const { id: projectId } = await params;
  const { error, view: requestedView } = await searchParams;
  const view: ScheduleView =
    requestedView === SCHEDULE_VIEW.finished
      ? SCHEDULE_VIEW.finished
      : SCHEDULE_VIEW.upcoming;
  const project = await getProject(projectId);
  const rounds = await getSchedule(projectId);

  const scoreOptionsOf = (match: Match) => {
    const winningSets = setsToWin(
      match.setCount ?? project.setting?.setCount ?? DEFAULT_SET_COUNT,
    );
    return Array.from(
      { length: winningSets - MIN_SCORE + 1 },
      (_, index) => MIN_SCORE + index,
    );
  };
  const total = rounds.reduce(
    (count, round) => count + round.matches.length,
    0,
  );
  const done = rounds.reduce(
    (count, round) =>
      count + round.matches.filter((match) => match.score1 !== null).length,
    0,
  );
  const finishedCount = rounds.reduce(
    (count, round) => count + round.matches.filter(isFinished).length,
    0,
  );
  const viewTabs = [
    {
      view: SCHEDULE_VIEW.upcoming,
      label: translate("schedule.view.upcoming", {
        count: total - finishedCount,
      }),
    },
    {
      view: SCHEDULE_VIEW.finished,
      label: translate("schedule.view.finished", { count: finishedCount }),
    },
  ];
  const roundMatches = rounds.flatMap((round) =>
    round.matches.map((match) => ({ match, roundNo: round.roundNo })),
  );
  const startBlockReason = (match: Match, roundNo: number) => {
    if (match.status === MATCH_STATUS.playing) return null;
    const playerIds = [match.player1Id, match.player2Id];
    const hasUnfinishedPrevious = roundMatches.some(
      (other) =>
        other.roundNo < roundNo &&
        !isFinished(other.match) &&
        (playerIds.includes(other.match.player1Id) ||
          playerIds.includes(other.match.player2Id)),
    );
    if (hasUnfinishedPrevious)
      return translate("schedule.status.previous-not-finished");
    const isTableInUse = roundMatches.some(
      (other) =>
        other.match.id !== match.id &&
        other.match.tableNo === match.tableNo &&
        other.match.status === MATCH_STATUS.playing,
    );
    return isTableInUse ? translate("schedule.status.table-in-use") : null;
  };
  const visibleRounds = rounds
    .map((round) => ({
      ...round,
      matches: round.matches.filter(
        (match) => isFinished(match) === (view === SCHEDULE_VIEW.finished),
      ),
    }))
    .filter((round) => round.matches.length > 0);

  return (
    <main className="container">
      <ProjectNav
        projectId={projectId}
        name={project.name}
        current={PROJECT_TAB.schedule}
      />
      <ErrorMessage message={error} />
      {rounds.length === 0 ? (
        <p className="muted">{translate("schedule.empty")}</p>
      ) : (
        <p className="muted">
          {translate("schedule.summary", {
            roundCount: rounds.length,
            total,
            done,
          })}
        </p>
      )}

      {rounds.length > 0 && (
        <nav className="tabs sub-tabs">
          {viewTabs.map((tab) => (
            <Link
              key={tab.view}
              href={`${projectPath(projectId, PROJECT_TAB.schedule)}?view=${tab.view}`}
              className={view === tab.view ? "tab active" : "tab"}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      )}

      {visibleRounds.map((round) => (
        <section key={round.id} className="card round">
          <h2>
            {translate("schedule.round.title", { roundNo: round.roundNo })}
          </h2>
          <table className="table">
            <tbody>
              {round.matches.map((match) => {
                const win1 =
                  match.score1 !== null &&
                  match.score2 !== null &&
                  match.score1 > match.score2;
                const win2 =
                  match.score1 !== null &&
                  match.score2 !== null &&
                  match.score2 > match.score1;
                const hasScore = match.score1 !== null && match.score2 !== null;
                const disabledReasons: Record<string, string | null> = {
                  [MATCH_STATUS.playing]: startBlockReason(
                    match,
                    round.roundNo,
                  ),
                  [MATCH_STATUS.finished]: hasScore
                    ? null
                    : translate("schedule.status.score-required"),
                };
                return (
                  <tr key={match.id}>
                    <td className="table-no">
                      {translate("schedule.table-no", {
                        tableNo: match.tableNo,
                      })}
                    </td>
                    <td className={win1 ? "winner right" : "right"}>
                      {playerLabel(match.player1)}
                    </td>
                    <td>
                      <ConfirmForm
                        key={`${match.score1}-${match.score2}`}
                        action={saveScore.bind(null, projectId, match.id)}
                        className="score-form"
                        confirmMessage={
                          match.status === MATCH_STATUS.before
                            ? translate("schedule.score.confirm-before-match")
                            : null
                        }
                      >
                        <select name="score1" defaultValue={match.score1 ?? ""}>
                          <option value="" />
                          {scoreOptionsOf(match).map((score) => (
                            <option key={score} value={score}>
                              {score}
                            </option>
                          ))}
                        </select>
                        <span>-</span>
                        <select name="score2" defaultValue={match.score2 ?? ""}>
                          <option value="" />
                          {scoreOptionsOf(match).map((score) => (
                            <option key={score} value={score}>
                              {score}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="small">
                          {translate("general.button.save")}
                        </button>
                      </ConfirmForm>
                    </td>
                    <td>
                      <form className="status-switch">
                        {MATCH_STATUSES.map((status) => (
                          <button
                            key={status}
                            type="submit"
                            formAction={updateMatchStatus.bind(
                              null,
                              projectId,
                              match.id,
                              status,
                            )}
                            className={
                              match.status === status
                                ? `small ${status} active`
                                : `small ${status}`
                            }
                            disabled={Boolean(disabledReasons[status])}
                            title={disabledReasons[status] ?? undefined}
                          >
                            {translate(`schedule.status.${status}`)}
                          </button>
                        ))}
                      </form>
                    </td>
                    <td className={win2 ? "winner" : ""}>
                      {playerLabel(match.player2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {view === SCHEDULE_VIEW.upcoming && round.rests.length > 0 && (
            <p className="rest">
              {translate("schedule.rest", {
                names: round.rests
                  .map((rest) => playerLabel(rest.player))
                  .join(translate("schedule.rest.separator")),
              })}
            </p>
          )}
        </section>
      ))}
    </main>
  );
}
