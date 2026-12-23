export {};
const request = require('supertest');
import { addPlayers, clearDb, createProject, startApi, stopApi } from '../testUtils';
import { MESSAGES } from '../../runtime/messages';

const UNKNOWN_ID = '00000000-0000-0000-0000-000000000000';

describe('Project API Tests', () => {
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

    it('POST: Creates a project with a trimmed name', async () => {
        const response = await request(app).post('/api/projects').send({ name: '  春季大会  ' });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('春季大会');
    });

    it('POST: Returns 400 when the name is empty', async () => {
        const response = await request(app).post('/api/projects').send({ name: '   ' });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.projectNameRequired);
    });

    it('POST: Returns 400 when the name is already used', async () => {
        await createProject(app, '春季大会');
        const response = await request(app).post('/api/projects').send({ name: '春季大会' });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.projectNameDuplicated);
    });

    it('GET: Lists projects with their player counts', async () => {
        const project = await createProject(app);
        await addPlayers(app, project.id, ['山田', '佐藤']);

        const response = await request(app).get('/api/projects');

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0]).toMatchObject({ id: project.id, playerCount: 2 });
    });

    it('GET: Gets a project with its players', async () => {
        const project = await createProject(app);
        await addPlayers(app, project.id, ['山田']);

        const response = await request(app).get(`/api/projects/${project.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.players.map(player => player.name)).toEqual(['山田']);
    });

    it('GET: Returns 404 for an unknown or invalid id', async () => {
        expect((await request(app).get(`/api/projects/${UNKNOWN_ID}`)).statusCode).toBe(404);
        expect((await request(app).get('/api/projects/invalid')).statusCode).toBe(404);
    });

    it('PUT: Renames a project', async () => {
        const project = await createProject(app, '春季大会');
        const response = await request(app).put(`/api/projects/${project.id}`).send({ name: '秋季大会' });

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('秋季大会');
    });

    it('PUT: Keeps the same name without a duplicate error', async () => {
        const project = await createProject(app, '春季大会');
        const response = await request(app).put(`/api/projects/${project.id}`).send({ name: '春季大会' });

        expect(response.statusCode).toBe(200);
    });

    it('DELETE: Deletes a project', async () => {
        const project = await createProject(app);
        const response = await request(app).delete(`/api/projects/${project.id}`);

        expect(response.statusCode).toBe(200);
        expect((await request(app).get(`/api/projects/${project.id}`)).statusCode).toBe(404);
    });
});
