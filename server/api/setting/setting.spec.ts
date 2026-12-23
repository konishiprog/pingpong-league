export {};
const request = require('supertest');
import { addPlayers, clearDb, createProject, getMatches, saveSetting, startApi, stopApi } from '../testUtils';
import { MESSAGES } from '../../runtime/messages';
import { DEFAULT_SET_COUNT, MATCH_TYPE } from '../../constants';

describe('Setting API Tests', () => {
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

    function putSetting(setting: any) {
        return request(app)
            .put(`/api/projects/${project.id}/setting`)
            .send({ tableCount: 2, setCount: DEFAULT_SET_COUNT, matchType: MATCH_TYPE.single, ...setting });
    }

    it('PUT: Saves the setting', async () => {
        const response = await putSetting({ tableCount: 3, setCount: 5, matchType: MATCH_TYPE.double });

        expect(response.statusCode).toBe(200);
        const projectResponse = await request(app).get(`/api/projects/${project.id}`);
        expect(projectResponse.body.setting).toMatchObject({
            tableCount: 3,
            setCount: 5,
            matchType: MATCH_TYPE.double,
        });
    });

    it.each([0, 1.5, 'abc'])('PUT: Returns 400 for table count %p', async tableCount => {
        const response = await putSetting({ tableCount });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.invalidTableCount);
    });

    it('PUT: Returns 400 for a set count that is not allowed', async () => {
        const response = await putSetting({ setCount: 4 });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.invalidSetCount);
    });

    it('PUT: Returns 400 for an unknown match type', async () => {
        const response = await putSetting({ matchType: 'triple' });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.invalidMatchType);
    });

    it('PUT: Returns 400 when changing the match type while players are registered', async () => {
        await saveSetting(app, project.id);
        await addPlayers(app, project.id, ['山田']);

        const response = await putSetting({ matchType: MATCH_TYPE.double });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.matchTypeLocked);
    });

    it('PUT: Remakes the schedule within the new table count', async () => {
        await saveSetting(app, project.id, { tableCount: 3 });
        await addPlayers(app, project.id, ['1', '2', '3', '4', '5', '6']);
        await request(app).post(`/api/projects/${project.id}/schedule`);

        await putSetting({ tableCount: 1 });

        const matches = await getMatches(app, project.id);
        expect(matches.every(match => match.tableNo === 1)).toBe(true);
    });

    it('PUT: Returns 404 for an unknown project', async () => {
        const response = await request(app)
            .put('/api/projects/00000000-0000-0000-0000-000000000000/setting')
            .send({ tableCount: 2, setCount: DEFAULT_SET_COUNT });

        expect(response.statusCode).toBe(404);
    });
});
