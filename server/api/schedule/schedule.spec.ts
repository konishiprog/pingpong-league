export {};
const request = require('supertest');
import { addPlayers, clearDb, createProject, getMatches, saveSetting, startApi, stopApi } from '../testUtils';
import { MESSAGES } from '../../runtime/messages';
import { MATCH_STATUS } from '../../constants';

describe('Schedule API Tests', () => {
    let app: any;
    let project: any;

    beforeAll(async () => {
        app = await startApi();
    });

    beforeEach(async () => {
        await clearDb();
        project = await createProject(app);
    });

    afterAll(async () => {
        await stopApi();
    });

    function generate() {
        return request(app).post(`/api/projects/${project.id}/schedule`);
    }

    it('POST: Returns 400 before the setting is saved', async () => {
        const response = await generate();

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.settingRequired);
    });

    it('POST: Returns 400 with fewer than 2 players', async () => {
        await saveSetting(app, project.id);
        await addPlayers(app, project.id, ['山田']);

        const response = await generate();

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.tooFewPlayers);
    });

    it('POST: Makes a round robin with every pair once', async () => {
        await saveSetting(app, project.id, { tableCount: 2 });
        await addPlayers(app, project.id, ['1', '2', '3', '4', '5']);

        const response = await generate();

        expect(response.statusCode).toBe(200);
        const matches = await getMatches(app, project.id);
        const pairKeys = matches.map(match => [match.player1Id, match.player2Id].sort().join('-'));
        expect(matches).toHaveLength(10);
        expect(new Set(pairKeys).size).toBe(10);
        expect(response.body.roundCount).toBe(new Set(matches.map(match => match.roundNo)).size);
    });

    it('GET: Lists rounds with matches and resting players', async () => {
        await saveSetting(app, project.id, { tableCount: 1 });
        await addPlayers(app, project.id, ['1', '2', '3']);
        await generate();

        const response = await request(app).get(`/api/projects/${project.id}/schedule`);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(3);
        for (const round of response.body) {
            expect(round.matches).toHaveLength(1);
            expect(round.rests).toHaveLength(1);
        }
    });

    it('POST: Keeps finished matches when remaking the schedule', async () => {
        await saveSetting(app, project.id, { tableCount: 1 });
        await addPlayers(app, project.id, ['1', '2', '3']);
        await generate();
        const [firstMatch] = await getMatches(app, project.id);
        await request(app).put(`/api/matches/${firstMatch.id}/score`).send({ score1: 2, score2: 0 });

        await generate();

        const matches = await getMatches(app, project.id);
        expect(matches).toHaveLength(3);
        expect(matches.find(match => match.id === firstMatch.id)).toMatchObject({
            roundNo: 1,
            status: MATCH_STATUS.finished,
        });
    });

    it('GET: Returns 404 for an invalid project id', async () => {
        const response = await request(app).get('/api/projects/invalid/schedule');

        expect(response.statusCode).toBe(404);
    });
});
