'use strict';

import { badRequest, isUuid, notFound } from '../utils';
import { MESSAGES } from '../messages';
import { MATCH_STATUS, MATCH_STATUSES, MIN_SCORE, setsToWin } from '../../constants';

export {};

let db: any;

function init(_db: any) {
    db = _db;
}

async function findMatch(matchId: string) {
    const match = isUuid(matchId) ? await db.Match.findByPk(matchId) : null;
    if (!match) notFound(MESSAGES.matchNotFound);
    return match;
}

const isForfeit = (match: any) => match.forfeit1 || match.forfeit2;

async function checkCanStart(match: any) {
    const round = await db.Round.findByPk(match.roundId);
    const projectMatches = await db.Match.findAll({
        include: [{ model: db.Round, as: 'round', where: { projectId: round.projectId }, attributes: ['roundNo'] }],
    });
    const playerIds = [match.player1Id, match.player2Id];
    const hasUnfinishedPrevious = projectMatches.some(
        other =>
            other.round.roundNo < round.roundNo &&
            other.status !== MATCH_STATUS.finished &&
            (playerIds.includes(other.player1Id) || playerIds.includes(other.player2Id))
    );
    if (hasUnfinishedPrevious) badRequest(MESSAGES.previousMatchNotFinished);
    const isTableInUse = projectMatches.some(
        other => other.id !== match.id && other.tableNo === match.tableNo && other.status === MATCH_STATUS.playing
    );
    if (isTableInUse) badRequest(MESSAGES.tableInUse);
}

async function updateStatus(matchId: string, statusData: any) {
    const match = await findMatch(matchId);
    const status = String(statusData?.status ?? '');
    if (!MATCH_STATUSES.includes(status)) badRequest(MESSAGES.invalidMatchStatus);
    if (status === MATCH_STATUS.finished && match.status !== MATCH_STATUS.finished) {
        if (isForfeit(match)) badRequest(MESSAGES.forfeitSaveRequired);
        if (match.score1 === null || match.score2 === null) badRequest(MESSAGES.scoreRequiredToFinish);
    }
    if (status === MATCH_STATUS.playing && match.status !== MATCH_STATUS.playing) await checkCanStart(match);
    await match.update({ status });
    return match.get({ plain: true });
}

async function saveForfeit(matchId: string) {
    const match = await findMatch(matchId);
    if (!isForfeit(match)) badRequest(MESSAGES.notForfeitMatch);
    await match.update({ score1: null, score2: null, setCount: null, status: MATCH_STATUS.finished });
    return match.get({ plain: true });
}

async function updateScore(matchId: string, scoreData: any) {
    const match = await findMatch(matchId);
    if (isForfeit(match)) badRequest(MESSAGES.forfeitSaveRequired);

    const round = await db.Round.findByPk(match.roundId);
    const setting = await db.ProjectSetting.findByPk(round.projectId);
    const setCount = match.setCount ?? setting.setCount;
    const winningSets = setsToWin(setCount);

    const raw1 = String(scoreData?.score1 ?? '').trim();
    const raw2 = String(scoreData?.score2 ?? '').trim();

    if (raw1 === '' && raw2 === '') {
        await match.update({ score1: null, score2: null, setCount: null, status: MATCH_STATUS.before });
        return match.get({ plain: true });
    }

    const score1 = Number(raw1);
    const score2 = Number(raw2);
    const isValid = (raw: string, score: number) =>
        raw !== '' && Number.isInteger(score) && score >= MIN_SCORE && score <= winningSets;
    if (
        !isValid(raw1, score1) ||
        !isValid(raw2, score2) ||
        Math.max(score1, score2) !== winningSets ||
        Math.min(score1, score2) === winningSets
    ) {
        const winScores = Array.from({ length: winningSets }, (_, lostSets) => [winningSets, lostSets]);
        const loseScores = winScores.map(([wonSets, lostSets]) => [lostSets, wonSets]).reverse();
        badRequest(MESSAGES.invalidScore([...winScores, ...loseScores].map(([own, opponent]) => `${own}-${opponent}`)));
    }

    await match.update({ score1, score2, setCount, status: MATCH_STATUS.finished });
    return match.get({ plain: true });
}

module.exports = {
    init,
    updateScore,
    updateStatus,
    saveForfeit,
};
