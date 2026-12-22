'use strict';

import { badRequest, isUuid, notFound } from '../utils';
import { DEFAULT_MATCH_TYPE, MATCH_TYPES, MIN_TABLE_COUNT, SET_COUNTS } from '../../constants';
import { MESSAGES } from '../messages';

export {};

let db: any;
let runtime: any;

function init(_db: any, _runtime: any) {
    db = _db;
    runtime = _runtime;
}

async function save(projectId: string, settingData: any) {
    const project = isUuid(projectId) ? await db.Project.findByPk(projectId) : null;
    if (!project) notFound(MESSAGES.projectNotFound);

    const tableCount = Number(settingData?.tableCount);
    const setCount = Number(settingData?.setCount);
    const matchType = String(settingData?.matchType ?? DEFAULT_MATCH_TYPE);

    if (!Number.isInteger(tableCount) || tableCount < MIN_TABLE_COUNT) badRequest(MESSAGES.invalidTableCount);
    if (!SET_COUNTS.includes(setCount)) badRequest(MESSAGES.invalidSetCount);
    if (!MATCH_TYPES.includes(matchType)) badRequest(MESSAGES.invalidMatchType);

    const currentSetting = await db.ProjectSetting.findByPk(projectId);
    const currentMatchType = currentSetting?.matchType ?? DEFAULT_MATCH_TYPE;
    if (currentMatchType !== matchType && (await db.Player.count({ where: { projectId } })) > 0) {
        badRequest(MESSAGES.matchTypeLocked);
    }
    await db.ProjectSetting.upsert({ projectId, tableCount, setCount, matchType });

    if (currentSetting?.tableCount !== tableCount) await runtime.schedule.regenerate(projectId);
}

module.exports = {
    init,
    save,
};
