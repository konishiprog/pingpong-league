export {};
import { api } from './index';
import { runtime } from '../runtime';
import { DEFAULT_SET_COUNT, MATCH_TYPE } from '../constants';
const models = require('../models');
const request = require('supertest');

let db: any;

export async function startApi() {
    await runtime.init();
    api.init(runtime);
    db = await models.db();
    return api.apiApp;
}

export function getDb() {
    return db;
}

export async function clearDb() {
    await db.Project.truncate({ cascade: true });
}

export async function stopApi() {
    await db.sequelize.close();
}

function expectOk(response: any) {
    if (response.statusCode !== 200) throw new Error(`${response.req.path}: ${JSON.stringify(response.body)}`);
    return response.body;
}

export async function createProject(app: any, name = 'テスト大会') {
    return expectOk(await request(app).post('/api/projects').send({ name }));
}

export async function saveSetting(app: any, projectId: string, setting: any = {}) {
    expectOk(
        await request(app)
            .put(`/api/projects/${projectId}/setting`)
            .send({ tableCount: 2, setCount: DEFAULT_SET_COUNT, matchType: MATCH_TYPE.single, ...setting })
    );
}

export async function addPlayers(app: any, projectId: string, names: string[]) {
    const players = [];
    for (const name of names) {
        players.push(
            expectOk(await request(app).post(`/api/projects/${projectId}/players`).send({ name, teamName: '' }))
        );
    }
    return players;
}

export async function getMatches(app: any, projectId: string) {
    const rounds = expectOk(await request(app).get(`/api/projects/${projectId}/schedule`));
    return rounds.flatMap(round => round.matches.map(match => ({ ...match, roundNo: round.roundNo })));
}
