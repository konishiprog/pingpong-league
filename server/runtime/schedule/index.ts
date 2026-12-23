'use strict';

import { generateSchedule, validate } from './scheduler';
import { badRequest, isUuid, notFound, teamIncludes } from '../utils';
import { MATCH_STATUS, MIN_PLAYER_COUNT } from '../../constants';
import { MESSAGES } from '../messages';

export {};

let db: any;

function init(_db: any) {
    db = _db;
}

async function getByProject(projectId: string) {
    if (!isUuid(projectId)) notFound(MESSAGES.projectNotFound);
    const rounds = await db.Round.findAll({
        where: { projectId },
        include: [
            {
                model: db.Match,
                as: 'matches',
                include: [
                    { model: db.Player, as: 'player1', include: teamIncludes(db) },
                    { model: db.Player, as: 'player2', include: teamIncludes(db) },
                ],
            },
            {
                model: db.Rest,
                as: 'rests',
                include: [{ model: db.Player, as: 'player', include: teamIncludes(db) }],
            },
        ],
        order: [
            ['roundNo', 'ASC'],
            [{ model: db.Match, as: 'matches' }, 'tableNo', 'ASC'],
            [{ model: db.Rest, as: 'rests' }, { model: db.Player, as: 'player' }, 'sortOrder', 'ASC'],
        ],
    });
    return rounds.map(round => round.get({ plain: true }));
}

async function generate(projectId: string) {
    const setting = isUuid(projectId) ? await db.ProjectSetting.findByPk(projectId) : null;
    if (!setting) badRequest(MESSAGES.settingRequired);

    const players = await db.Player.findAll({ where: { projectId }, order: [['sortOrder', 'ASC']] });
    const error = validate(players.length, setting.tableCount);
    if (error) badRequest(error);

    const transaction = await db.sequelize.transaction();
    try {
        const rounds = await db.Round.findAll({
            where: { projectId },
            include: [
                { model: db.Match, as: 'matches' },
                { model: db.Rest, as: 'rests' },
            ],
            order: [['roundNo', 'ASC']],
            transaction,
        });
        await db.Match.destroy({
            where: { roundId: rounds.map(round => round.id), status: MATCH_STATUS.before },
            transaction,
        });

        const keptRounds = [];
        for (const round of rounds) {
            const keptMatches = round.matches.filter(match => match.status !== MATCH_STATUS.before);
            if (keptMatches.length === 0) {
                await round.destroy({ transaction });
                continue;
            }
            const participantIds = new Set([
                ...round.rests.map(rest => rest.playerId),
                ...round.matches.flatMap(match => [match.player1Id, match.player2Id]),
            ]);
            keptRounds.push({ round, keptMatches, participantIds });
        }

        const keptMatches = keptRounds.flatMap(keptRound => keptRound.keptMatches);
        const lastRound = keptRounds.at(-1);
        const lastRoundMatches = lastRound?.keptMatches ?? [];
        const playingMatches = keptMatches.filter(match => match.status === MATCH_STATUS.playing);
        const busyMatches = [...lastRoundMatches, ...playingMatches];
        const usedTableNos = new Set(busyMatches.map(match => match.tableNo));

        const withdrawnIds = new Set(players.filter(player => player.withdrawn).map(player => player.id));
        function withForfeit(match) {
            return {
                ...match,
                forfeit1: withdrawnIds.has(match.player1Id),
                forfeit2: withdrawnIds.has(match.player2Id),
            };
        }

        const result = generateSchedule(
            players.map(player => ({ id: player.id, teamId: player.teamId })),
            setting.tableCount,
            keptMatches.map(match => [match.player1Id, match.player2Id]),
            new Map(
                lastRoundMatches.flatMap(match => [
                    [match.player1Id, match.tableNo],
                    [match.player2Id, match.tableNo],
                ])
            ),
            {
                busyPlayerIds: busyMatches.flatMap(match => [match.player1Id, match.player2Id]),
                freeTableNos: lastRound
                    ? Array.from({ length: setting.tableCount }, (_, index) => index + 1).filter(
                          tableNo => !usedTableNos.has(tableNo)
                      )
                    : [],
            }
        );

        if (lastRound) {
            await db.Match.bulkCreate(
                result.currentRoundMatches.map(match => ({ ...withForfeit(match), roundId: lastRound.round.id })),
                { transaction }
            );
            lastRound.keptMatches = [...lastRound.keptMatches, ...result.currentRoundMatches];
            for (const match of result.currentRoundMatches) {
                lastRound.participantIds.add(match.player1Id);
                lastRound.participantIds.add(match.player2Id);
            }
        }

        for (const [index, { round, keptMatches: roundMatches, participantIds }] of keptRounds.entries()) {
            await round.update({ roundNo: index + 1 }, { transaction });
            await db.Rest.destroy({ where: { roundId: round.id }, transaction });
            const playing = new Set(roundMatches.flatMap(match => [match.player1Id, match.player2Id]));
            await db.Rest.bulkCreate(
                players
                    .filter(player => !playing.has(player.id) && participantIds.has(player.id))
                    .map(player => ({ roundId: round.id, playerId: player.id })),
                { transaction }
            );
        }

        for (const [index, scheduledRound] of result.rounds.entries()) {
            const round = await db.Round.create({ projectId, roundNo: keptRounds.length + index + 1 }, { transaction });
            await db.Match.bulkCreate(
                scheduledRound.matches.map(match => ({ ...withForfeit(match), roundId: round.id })),
                { transaction }
            );
            await db.Rest.bulkCreate(
                scheduledRound.restIds.map(playerId => ({ roundId: round.id, playerId })),
                { transaction }
            );
        }
        await setting.update({ scheduledAt: new Date() }, { transaction });

        await transaction.commit();
        return { roundCount: keptRounds.length + result.rounds.length, sameTeamMatches: result.sameTeamMatches };
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}

async function regenerate(projectId: string) {
    const hasSchedule = (await db.Round.count({ where: { projectId } })) > 0;
    if (!hasSchedule) return;
    const playerCount = await db.Player.count({ where: { projectId } });
    if (playerCount < MIN_PLAYER_COUNT) await clear(projectId);
    else await generate(projectId);
}

async function clear(projectId: string, transaction?) {
    await db.Round.destroy({ where: { projectId }, transaction });
    await db.ProjectSetting.update({ scheduledAt: null }, { where: { projectId }, transaction });
}

module.exports = {
    init,
    getByProject,
    generate,
    regenerate,
    clear,
};
