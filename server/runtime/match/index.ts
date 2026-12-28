'use strict';

import { badRequest, isUuid, notFound } from '../utils';
import { MESSAGES } from '../messages';
import { FORFEIT_RESULT, FORFEIT_RESULTS, MATCH_STATUS, MATCH_STATUSES, MIN_SCORE, setsToWin } from '../../constants';

export {};

let db: any;

const SWAPPING_TABLE_NO = 0;

function init(_db: any) {
    db = _db;
}

async function findMatch(matchId: string) {
    const match = isUuid(matchId) ? await db.Match.findByPk(matchId) : null;
    if (!match) notFound(MESSAGES.matchNotFound);
    return match;
}

function isForfeit(match: any) {
    return match.forfeit1 || match.forfeit2;
}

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

    const usedTableNos = new Set(
        projectMatches
            .filter(other => other.id !== match.id && other.status === MATCH_STATUS.playing)
            .map(other => other.tableNo)
    );
    if (!usedTableNos.has(match.tableNo)) return { tableNo: match.tableNo, holder: null };

    const setting = await db.ProjectSetting.findByPk(round.projectId);
    const roundMatches = projectMatches.filter(other => other.roundId === match.roundId && other.id !== match.id);
    function holderOf(tableNo: number) {
        return roundMatches.find(other => other.tableNo === tableNo);
    }
    const freeTableNos = Array.from({ length: setting.tableCount }, (_, index) => index + 1).filter(
        tableNo => !usedTableNos.has(tableNo)
    );
    const tableNo =
        freeTableNos.find(tableNo => !holderOf(tableNo)) ??
        freeTableNos.find(tableNo => holderOf(tableNo).status === MATCH_STATUS.before) ??
        freeTableNos[0];
    if (tableNo === undefined) badRequest(MESSAGES.noFreeTable);
    return { tableNo, holder: holderOf(tableNo) ?? null };
}

async function updateStatus(matchId: string, statusData: any) {
    const match = await findMatch(matchId);
    const status = String(statusData?.status ?? '');
    if (!MATCH_STATUSES.includes(status)) badRequest(MESSAGES.invalidMatchStatus);
    if (status === MATCH_STATUS.finished && match.status !== MATCH_STATUS.finished) {
        if (isForfeit(match)) badRequest(MESSAGES.forfeitSaveRequired);
        if (match.score1 === null || match.score2 === null) badRequest(MESSAGES.scoreRequiredToFinish);
    }
    const { tableNo, holder } =
        status === MATCH_STATUS.playing && match.status !== MATCH_STATUS.playing
            ? await checkCanStart(match)
            : { tableNo: match.tableNo, holder: null };

    const transaction = await db.sequelize.transaction();
    try {
        const previousTableNo = match.tableNo;
        await holder?.update({ tableNo: SWAPPING_TABLE_NO }, { transaction });
        await match.update({ status, tableNo }, { transaction });
        await holder?.update({ tableNo: previousTableNo }, { transaction });
        await transaction.commit();
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
    return match.get({ plain: true });
}

async function updateScore(matchId: string, scoreData: any) {
    const match = await findMatch(matchId);

    const round = await db.Round.findByPk(match.roundId);
    const setting = await db.ProjectSetting.findByPk(round.projectId);
    const setCount = match.setCount ?? setting.setCount;
    const winningSets = setsToWin(setCount);

    const raw1 = String(scoreData?.score1 ?? '').trim();
    const raw2 = String(scoreData?.score2 ?? '').trim();

    if (raw1 === '' && raw2 === '') {
        await match.update({
            score1: null,
            score2: null,
            setCount: null,
            forfeit1: false,
            forfeit2: false,
            status: MATCH_STATUS.before,
        });
        return match.get({ plain: true });
    }

    const results = [raw1, raw2];
    if (results.some(result => FORFEIT_RESULTS.includes(result))) {
        if (!results.every(result => FORFEIT_RESULTS.includes(result)) || !results.includes(FORFEIT_RESULT.lose)) {
            badRequest(MESSAGES.invalidForfeit);
        }
        await match.update({
            score1: null,
            score2: null,
            setCount: null,
            forfeit1: raw1 === FORFEIT_RESULT.lose,
            forfeit2: raw2 === FORFEIT_RESULT.lose,
            status: MATCH_STATUS.finished,
        });
        return match.get({ plain: true });
    }

    const score1 = Number(raw1);
    const score2 = Number(raw2);
    function isValid(raw: string, score: number) {
        return raw !== '' && Number.isInteger(score) && score >= MIN_SCORE && score <= winningSets;
    }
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

    await match.update({
        score1,
        score2,
        setCount,
        forfeit1: false,
        forfeit2: false,
        status: MATCH_STATUS.finished,
    });
    return match.get({ plain: true });
}

module.exports = {
    init,
    updateScore,
    updateStatus,
};
