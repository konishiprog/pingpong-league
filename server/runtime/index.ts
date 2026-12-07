'use strict';

import { logger } from './logger';

const project = require('./project');
const setting = require('./setting');
const player = require('./player');
const schedule = require('./schedule');
const match = require('./match');
const standings = require('./standings');

let db = require('./../models');

async function init() {
    db = await db.db();

    project.init(db);
    setting.init(db, runtime);
    player.init(db, runtime);
    schedule.init(db);
    match.init(db);
    standings.init(db);
}

const runtime = {
    init,
    logger,

    project,
    setting,
    player,
    schedule,
    match,
    standings,
};

export { runtime };
