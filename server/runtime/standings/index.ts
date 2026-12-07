'use strict';

import { computeStandings } from './standings';
import { isUuid, notFound } from '../utils';
import { MESSAGES } from '../messages';

export {};

let db: any;

function init(_db: any) {
    db = _db;
}

async function getByProject(projectId: string) {
    if (!isUuid(projectId)) notFound(MESSAGES.projectNotFound);
    const players = await db.Player.findAll({
        where: { projectId },
        include: [{ model: db.Team, as: 'team' }],
        order: [['sortOrder', 'ASC']],
    });
    const matches = await db.Match.findAll({
        include: [{ model: db.Round, as: 'round', where: { projectId }, attributes: [] }],
    });

    return computeStandings(
        players.map(player => ({
            id: player.id,
            code: player.code,
            name: player.name,
            teamName: player.team?.name ?? null,
        })),
        matches.map(match => ({
            player1Id: match.player1Id,
            player2Id: match.player2Id,
            score1: match.score1,
            score2: match.score2,
        }))
    );
}

module.exports = {
    init,
    getByProject,
};
