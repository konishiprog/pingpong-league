'use strict';

import { badRequest, isUuid, notFound } from '../utils';
import { MIN_TABLE_COUNT, SET_COUNTS } from '../../constants';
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

    if (!Number.isInteger(tableCount) || tableCount < MIN_TABLE_COUNT) badRequest(MESSAGES.invalidTableCount);
    if (!SET_COUNTS.includes(setCount)) badRequest(MESSAGES.invalidSetCount);

    const currentSetting = await db.ProjectSetting.findByPk(projectId);
    await db.ProjectSetting.upsert({ projectId, tableCount, setCount });

    if (currentSetting?.tableCount !== tableCount) await runtime.schedule.regenerate(projectId);
}

module.exports = {
    init,
    save,
};
