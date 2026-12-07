'use strict';

import { badRequest, isUuid, notFound } from '../utils';
import { MESSAGES } from '../messages';

export {};

let db: any;

function init(_db: any) {
    db = _db;
}

async function getAll() {
    const projects = await db.Project.findAll({
        include: [
            { model: db.ProjectSetting, as: 'setting' },
            { model: db.Player, as: 'players', attributes: ['id'] },
        ],
        order: [['createdAt', 'DESC']],
    });
    return projects.map(project => {
        const { players, ...projectData } = project.get({ plain: true });
        return { ...projectData, playerCount: players.length };
    });
}

async function getById(projectId: string) {
    const project = isUuid(projectId)
        ? await db.Project.findByPk(projectId, {
              include: [
                  { model: db.ProjectSetting, as: 'setting' },
                  { model: db.Player, as: 'players', include: [{ model: db.Team, as: 'team' }] },
              ],
              order: [[{ model: db.Player, as: 'players' }, 'sortOrder', 'ASC']],
          })
        : null;
    if (!project) notFound(MESSAGES.projectNotFound);
    return project.get({ plain: true });
}

async function toName(projectData: any, projectId?: string) {
    const name = String(projectData?.name ?? '').trim();
    if (!name) badRequest(MESSAGES.projectNameRequired);
    const sameNameProject = await db.Project.findOne({ where: { name } });
    if (sameNameProject && sameNameProject.id !== projectId) badRequest(MESSAGES.projectNameDuplicated);
    return name;
}

async function create(projectData: any) {
    const project = await db.Project.create({ name: await toName(projectData) });
    return project.get({ plain: true });
}

async function update(projectId: string, projectData: any) {
    const project = isUuid(projectId) ? await db.Project.findByPk(projectId) : null;
    if (!project) notFound(MESSAGES.projectNotFound);
    await project.update({ name: await toName(projectData, projectId) });
    return project.get({ plain: true });
}

async function deleteProject(projectId: string) {
    if (!isUuid(projectId)) notFound(MESSAGES.projectNotFound);
    await db.Project.destroy({ where: { id: projectId } });
}

module.exports = {
    init,
    getAll,
    getById,
    create,
    update,
    deleteProject,
};
