'use strict';

import { badRequest, isUuid, notFound, toCode, teamIncludes } from '../utils';
import { MESSAGES } from '../messages';
import { MATCH_TYPE } from '../../constants';

export {};
const { Op } = require('sequelize');

let db: any;
let runtime: any;

function init(_db: any, _runtime: any) {
    db = _db;
    runtime = _runtime;
}

async function getByProject(projectId: string) {
    if (!isUuid(projectId)) notFound(MESSAGES.projectNotFound);
    const players = await db.Player.findAll({
        where: { projectId },
        include: teamIncludes(db),
        order: [['sortOrder', 'ASC']],
    });
    return players.map(player => player.get({ plain: true }));
}

async function findPlayer(playerId: string, transaction?) {
    const player = isUuid(playerId) ? await db.Player.findByPk(playerId, { transaction }) : null;
    if (!player) notFound(MESSAGES.playerNotFound);
    return player;
}

async function findTeamId(projectId: string, teamName: any, transaction) {
    const name = String(teamName ?? '').trim();
    if (!name) return null;
    const [team] = await db.Team.findOrCreate({ where: { projectId, name }, transaction });
    return team.id;
}

async function isDoubleProject(projectId: string, transaction) {
    const setting = await db.ProjectSetting.findByPk(projectId, { transaction });
    return setting?.matchType === MATCH_TYPE.double;
}

async function applyPlayerData(player: any, playerData: any, transaction) {
    const name = String(playerData?.name ?? '').trim();
    if (!name) badRequest(MESSAGES.playerNameRequired);
    const teamId = await findTeamId(player.projectId, playerData?.teamName, transaction);

    if (!(await isDoubleProject(player.projectId, transaction))) {
        await player.update({ name, teamId, partnerName: null, partnerTeamId: null }, { transaction });
        return;
    }
    const partnerName = String(playerData?.partnerName ?? '').trim();
    if (!partnerName) badRequest(MESSAGES.partnerNameRequired);
    const partnerTeamId = await findTeamId(player.projectId, playerData?.partnerTeamName, transaction);
    await player.update({ name, teamId, partnerName, partnerTeamId }, { transaction });
}

async function deleteUnusedTeams(projectId: string, transaction) {
    const usedTeams = await db.Player.findAll({
        where: { projectId },
        attributes: ['teamId', 'partnerTeamId'],
        transaction,
    });
    const usedTeamIds = [
        ...new Set(usedTeams.flatMap(player => [player.teamId, player.partnerTeamId]).filter(Boolean)),
    ];
    await db.Team.destroy({
        where: usedTeamIds.length > 0 ? { projectId, id: { [Op.notIn]: usedTeamIds } } : { projectId },
        transaction,
    });
}

async function withTransaction<T>(callback: (transaction) => Promise<T>): Promise<T> {
    const transaction = await db.sequelize.transaction();
    try {
        const result = await callback(transaction);
        await transaction.commit();
        return result;
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}

async function create(projectId: string, playerData: any) {
    const project = isUuid(projectId) ? await db.Project.findByPk(projectId) : null;
    if (!project) notFound(MESSAGES.projectNotFound);

    const createdPlayer = await withTransaction(async transaction => {
        const sortOrder = await db.Player.count({ where: { projectId }, transaction });
        const code = toCode(sortOrder);
        const player = await db.Player.create({ projectId, code, name: code, sortOrder }, { transaction });
        await applyPlayerData(player, playerData, transaction);
        return player.get({ plain: true });
    });
    await runtime.schedule.regenerate(projectId);
    return createdPlayer;
}

async function update(playerId: string, playerData: any) {
    const player = await findPlayer(playerId);

    return withTransaction(async transaction => {
        await applyPlayerData(player, playerData, transaction);
        await deleteUnusedTeams(player.projectId, transaction);
        return player.get({ plain: true });
    });
}

async function updateWithdrawn(playerId: string, withdrawnData: any) {
    const player = await findPlayer(playerId);
    await player.update({ withdrawn: Boolean(withdrawnData?.withdrawn) });
    return player.get({ plain: true });
}

async function saveAll(projectId: string, playersData: any[]) {
    if (!isUuid(projectId)) notFound(MESSAGES.projectNotFound);
    const players = await db.Player.findAll({ where: { projectId } });
    const dataById = new Map((playersData ?? []).map(data => [data.id, data]));

    await withTransaction(async transaction => {
        for (const player of players) {
            const data = dataById.get(player.id);
            if (data) await applyPlayerData(player, data, transaction);
        }
        await deleteUnusedTeams(projectId, transaction);
    });
}

async function deletePlayer(playerId: string) {
    const player = await findPlayer(playerId);
    const projectId = player.projectId;

    await withTransaction(async transaction => {
        await player.destroy({ transaction });

        const followers = await db.Player.findAll({
            where: { projectId, sortOrder: { [Op.gt]: player.sortOrder } },
            order: [['sortOrder', 'ASC']],
            transaction,
        });
        for (const follower of followers) {
            const sortOrder = follower.sortOrder - 1;
            await follower.update({ sortOrder, code: toCode(sortOrder) }, { transaction });
        }

        await deleteUnusedTeams(projectId, transaction);
    });
    await runtime.schedule.regenerate(projectId);
}

module.exports = {
    init,
    getByProject,
    create,
    update,
    updateWithdrawn,
    saveAll,
    deletePlayer,
};
