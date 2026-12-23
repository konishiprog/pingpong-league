'use strict';

import { computeStandings } from './standings';
import { isUuid, notFound, teamIncludes } from '../utils';
import { MESSAGES } from '../messages';
import { PAIR_SEPARATOR } from '../../constants';

export {};

let db: any;

function init(_db: any) {
    db = _db;
}

async function getByProject(projectId: string) {
    if (!isUuid(projectId)) notFound(MESSAGES.projectNotFound);
    const players = await db.Player.findAll({
        where: { projectId },
        include: teamIncludes(db),
        order: [['sortOrder', 'ASC']],
    });
    const matches = await db.Match.findAll({
        include: [{ model: db.Round, as: 'round', where: { projectId }, attributes: [] }],
    });

    return computeStandings(
        players.map(player => ({
            id: player.id,
            code: player.code,
            name: player.partnerName ? [player.name, player.partnerName].join(PAIR_SEPARATOR) : player.name,
            teamName:
                [...new Set([player.team?.name, player.partnerTeam?.name].filter(Boolean))].join(PAIR_SEPARATOR) ||
                null,
        })),
        matches.map(match => ({
            player1Id: match.player1Id,
            player2Id: match.player2Id,
            score1: match.score1,
            score2: match.score2,
            forfeit1: match.forfeit1,
            forfeit2: match.forfeit2,
            status: match.status,
        }))
    );
}

module.exports = {
    init,
    getByProject,
};
