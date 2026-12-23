export {};
const request = require('supertest');
import { addPlayers, clearDb, createProject, getMatches, saveSetting, startApi, stopApi } from '../testUtils';
import { MATCH_TYPE } from '../../constants';

describe('Standings API Tests', () => {
    let app: any;

    beforeAll(async () => {
        app = await startApi();
    });

    beforeEach(async () => {
        await clearDb();
    });

    afterAll(async () => {
        await stopApi();
    });

    it('GET: Ranks players by their results', async () => {
        const project = await createProject(app);
        await saveSetting(app, project.id, { tableCount: 1 });
        const [winner] = await addPlayers(app, project.id, ['山田', '佐藤']);
        await request(app).post(`/api/projects/${project.id}/schedule`);
        const [match] = await getMatches(app, project.id);
        const [score1, score2] = match.player1Id === winner.id ? [2, 0] : [0, 2];
        await request(app).put(`/api/matches/${match.id}/score`).send({ score1, score2 });

        const response = await request(app).get(`/api/projects/${project.id}/standings`);

        expect(response.statusCode).toBe(200);
        expect(response.body.map(row => [row.rank, row.name, row.wins])).toEqual([
            [1, '山田', 1],
            [2, '佐藤', 0],
        ]);
    });

    it('GET: Shows a pair as one row with both names and teams', async () => {
        const project = await createProject(app);
        await saveSetting(app, project.id, { matchType: MATCH_TYPE.double });
        await request(app)
            .post(`/api/projects/${project.id}/players`)
            .send({ name: '山田', teamName: 'A高校', partnerName: '佐藤', partnerTeamName: 'B高校' });

        const response = await request(app).get(`/api/projects/${project.id}/standings`);

        expect(response.body[0]).toMatchObject({ name: '山田・佐藤', teamName: 'A高校・B高校' });
    });

    it('GET: Returns 404 for an invalid project id', async () => {
        const response = await request(app).get('/api/projects/invalid/standings');

        expect(response.statusCode).toBe(404);
    });
});
