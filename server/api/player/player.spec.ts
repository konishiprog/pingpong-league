export {};
const request = require('supertest');
import { addPlayers, clearDb, createProject, getMatches, saveSetting, startApi, stopApi } from '../testUtils';
import { MESSAGES } from '../../runtime/messages';
import { MATCH_TYPE } from '../../constants';

describe('Player API Tests', () => {
    let app: any;
    let project: any;

    beforeAll(async () => {
        app = await startApi();
    });

    beforeEach(async () => {
        await clearDb();
        project = await createProject(app);
        await saveSetting(app, project.id);
    });

    afterAll(async () => {
        await stopApi();
    });

    function postPlayer(playerData: any) {
        return request(app).post(`/api/projects/${project.id}/players`).send(playerData);
    }

    async function getPlayers() {
        const response = await request(app).get(`/api/projects/${project.id}/players`);
        return response.body;
    }

    it('POST: Registers a player with a numbered code and a team', async () => {
        const response = await postPlayer({ name: ' 山田 ', teamName: 'A高校' });

        expect(response.statusCode).toBe(200);
        const [player] = await getPlayers();
        expect(player).toMatchObject({ code: '1', name: '山田', partnerName: null });
        expect(player.team.name).toBe('A高校');
    });

    it('POST: Shares one team between players with the same team name', async () => {
        await postPlayer({ name: '山田', teamName: 'A高校' });
        await postPlayer({ name: '佐藤', teamName: 'A高校' });

        const players = await getPlayers();
        expect(players[0].teamId).toBe(players[1].teamId);
    });

    it('POST: Returns 400 when the name is empty', async () => {
        const response = await postPlayer({ name: '  ' });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.playerNameRequired);
    });

    it('POST: Registers a pair in a doubles project', async () => {
        const doublesProject = await createProject(app, 'ダブルス大会');
        await saveSetting(app, doublesProject.id, { matchType: MATCH_TYPE.double });

        const response = await request(app)
            .post(`/api/projects/${doublesProject.id}/players`)
            .send({ name: '山田', teamName: 'A高校', partnerName: '佐藤', partnerTeamName: 'B高校' });

        expect(response.statusCode).toBe(200);
        const playersResponse = await request(app).get(`/api/projects/${doublesProject.id}/players`);
        expect(playersResponse.body[0]).toMatchObject({ name: '山田', partnerName: '佐藤' });
        expect(playersResponse.body[0].partnerTeam.name).toBe('B高校');
    });

    it('POST: Returns 400 when the partner name is missing in a doubles project', async () => {
        const doublesProject = await createProject(app, 'ダブルス大会');
        await saveSetting(app, doublesProject.id, { matchType: MATCH_TYPE.double });

        const response = await request(app)
            .post(`/api/projects/${doublesProject.id}/players`)
            .send({ name: '山田', partnerName: '' });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(MESSAGES.partnerNameRequired);
    });

    it('POST: Returns 404 for an unknown project', async () => {
        const response = await request(app)
            .post('/api/projects/00000000-0000-0000-0000-000000000000/players')
            .send({ name: '山田' });

        expect(response.statusCode).toBe(404);
    });

    it('POST: Adds the new player to an existing schedule', async () => {
        await addPlayers(app, project.id, ['1', '2']);
        await request(app).post(`/api/projects/${project.id}/schedule`);

        const [player] = await addPlayers(app, project.id, ['3']);

        const matches = await getMatches(app, project.id);
        expect(matches).toHaveLength(3);
        expect(matches.some(match => match.player1Id === player.id || match.player2Id === player.id)).toBe(true);
    });

    it('PUT: Updates the name and team of a player', async () => {
        const [player] = await addPlayers(app, project.id, ['山田']);

        const response = await request(app).put(`/api/players/${player.id}`).send({ name: '山本', teamName: 'B高校' });

        expect(response.statusCode).toBe(200);
        const [updatedPlayer] = await getPlayers();
        expect(updatedPlayer.name).toBe('山本');
        expect(updatedPlayer.team.name).toBe('B高校');
    });

    it('PUT: Saves all players at once', async () => {
        const players = await addPlayers(app, project.id, ['山田', '佐藤']);

        const response = await request(app)
            .put(`/api/projects/${project.id}/players`)
            .send(players.map(player => ({ id: player.id, name: `${player.name}2`, teamName: 'A高校' })));

        expect(response.statusCode).toBe(200);
        expect((await getPlayers()).map(player => player.name)).toEqual(['山田2', '佐藤2']);
    });

    it('PUT: Toggles withdrawn', async () => {
        const [player] = await addPlayers(app, project.id, ['山田']);

        const response = await request(app).put(`/api/players/${player.id}/withdrawn`).send({ withdrawn: true });

        expect(response.statusCode).toBe(200);
        expect(response.body.withdrawn).toBe(true);
    });

    it('PUT: Returns 404 for an unknown player', async () => {
        const response = await request(app)
            .put('/api/players/00000000-0000-0000-0000-000000000000')
            .send({ name: '山田' });

        expect(response.statusCode).toBe(404);
    });

    it('DELETE: Deletes a player and renumbers the following codes', async () => {
        const players = await addPlayers(app, project.id, ['山田', '佐藤', '鈴木']);

        const response = await request(app).delete(`/api/players/${players[0].id}`);

        expect(response.statusCode).toBe(200);
        expect((await getPlayers()).map(player => [player.code, player.name])).toEqual([
            ['1', '佐藤'],
            ['2', '鈴木'],
        ]);
    });
});
