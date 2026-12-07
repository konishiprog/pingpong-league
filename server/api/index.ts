export {};
import express, { Express, Request, Response } from 'express';

const projectApi = require('./project');
const settingApi = require('./setting');
const playerApi = require('./player');
const scheduleApi = require('./schedule');
const matchApi = require('./match');
const standingsApi = require('./standings');

let apiApp: Express;

function init(runtime: any) {
    apiApp = express();
    apiApp.use(express.json());

    projectApi.init(runtime);
    apiApp.use(projectApi.app());
    settingApi.init(runtime);
    apiApp.use(settingApi.app());
    playerApi.init(runtime);
    apiApp.use(playerApi.app());
    scheduleApi.init(runtime);
    apiApp.use(scheduleApi.app());
    matchApi.init(runtime);
    apiApp.use(matchApi.app());
    standingsApi.init(runtime);
    apiApp.use(standingsApi.app());

    apiApp.get('/healthCheck', function (req: Request, res: Response) {
        res.status(200).end();
    });
}

const api = {
    init: init,

    get apiApp() {
        return apiApp;
    },
};

export { api };
