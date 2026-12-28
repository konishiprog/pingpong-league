export {};
const request = require('supertest');
import { addPlayers, clearDb, createProject, getDb, getMatches, saveSetting, startApi, stopApi } from '../testUtils';
import { MESSAGES } from '../../runtime/messages';
import { FORFEIT_RESULT, MATCH_STATUS } from '../../constants';

describe('Match API Tests', () => {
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

    async function createSingleMatch() {
        await saveSetting(app, project.id, { tableCount: 1 });
        await addPlayers(app, project.id, ['山田', '佐藤']);
        await request(app).post(`/api/projects/${project.id}/schedule`);
        const [match] = await getMatches(app, project.id);
        return match;
    }

    async function createRounds(tableCount: number, rounds: any[][]) {
        const db = getDb();
        await saveSetting(app, project.id, { tableCount });
        const players = await addPlayers(app, project.id, ['1', '2', '3', '4', '5', '6']);
        const matches = [];
        for (const [index, roundMatches] of rounds.entries()) {
            const round = await db.Round.create({ projectId: project.id, roundNo: index + 1 });
            for (const { tableNo, playerIndexes, ...matchData } of roundMatches) {
                const match = await db.Match.create({
                    roundId: round.id,
                    tableNo,
                    player1Id: players[playerIndexes[0]].id,
                    player2Id: players[playerIndexes[1]].id,
                    ...matchData,
                });
                matches.push(match);
            }
        }
        return matches;
    }

    function putStatus(matchId: string, status: string) {
        return request(app).put(`/api/matches/${matchId}/status`).send({ status });
    }

    function putScore(matchId: string, score1: any, score2: any) {
        return request(app).put(`/api/matches/${matchId}/score`).send({ score1, score2 });
    }

    async function tableNoOf(matchId: string) {
        const match = await getDb().Match.findByPk(matchId);
        return match.tableNo;
    }

    describe('score', () => {
        it('PUT: Saves a valid score and finishes the match', async () => {
            const match = await createSingleMatch();

            const response = await request(app).put(`/api/matches/${match.id}/score`).send({ score1: 2, score2: 1 });

            expect(response.statusCode).toBe(200);
            expect(response.body).toMatchObject({ score1: 2, score2: 1, status: MATCH_STATUS.finished });
        });

        it.each([
            [3, 0],
            [2, 2],
            [1, 1],
            [2, ''],
        ])('PUT: Returns 400 for score %p-%p', async (score1, score2) => {
            const match = await createSingleMatch();

            const response = await request(app).put(`/api/matches/${match.id}/score`).send({ score1, score2 });

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.invalidScore(['2-0', '2-1', '1-2', '0-2']));
        });

        it('PUT: Clears the score and puts the match back before playing', async () => {
            const match = await createSingleMatch();
            await request(app).put(`/api/matches/${match.id}/score`).send({ score1: 2, score2: 0 });

            const response = await request(app).put(`/api/matches/${match.id}/score`).send({ score1: '', score2: '' });

            expect(response.statusCode).toBe(200);
            expect(response.body).toMatchObject({ score1: null, score2: null, status: MATCH_STATUS.before });
        });

        it('PUT: Returns 404 for an unknown match', async () => {
            const response = await request(app)
                .put('/api/matches/00000000-0000-0000-0000-000000000000/score')
                .send({ score1: 2, score2: 0 });

            expect(response.statusCode).toBe(404);
        });
    });

    describe('forfeit', () => {
        async function createForfeitMatch() {
            await saveSetting(app, project.id, { tableCount: 1 });
            const [player] = await addPlayers(app, project.id, ['山田', '佐藤']);
            await request(app).put(`/api/players/${player.id}/withdrawn`).send({ withdrawn: true });
            await request(app).post(`/api/projects/${project.id}/schedule`);
            const [match] = await getMatches(app, project.id);
            return match;
        }

        it('marks the withdrawn player as a forfeit when the schedule is made', async () => {
            const match = await createForfeitMatch();

            expect(match.forfeit1 || match.forfeit2).toBe(true);
        });

        it.each([
            [FORFEIT_RESULT.win, FORFEIT_RESULT.lose, false, true],
            [FORFEIT_RESULT.lose, FORFEIT_RESULT.win, true, false],
            [FORFEIT_RESULT.lose, FORFEIT_RESULT.lose, true, true],
        ])('PUT: Saves %p-%p and finishes the match', async (score1, score2, forfeit1, forfeit2) => {
            const match = await createSingleMatch();

            const response = await putScore(match.id, score1, score2);

            expect(response.statusCode).toBe(200);
            expect(response.body).toMatchObject({
                score1: null,
                score2: null,
                forfeit1,
                forfeit2,
                status: MATCH_STATUS.finished,
            });
        });

        it.each([
            [FORFEIT_RESULT.win, FORFEIT_RESULT.win],
            [FORFEIT_RESULT.win, ''],
            ['', FORFEIT_RESULT.lose],
            [2, FORFEIT_RESULT.lose],
        ])('PUT: Returns 400 for %p-%p', async (score1, score2) => {
            const match = await createSingleMatch();

            const response = await putScore(match.id, score1, score2);

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.invalidForfeit);
        });

        it('PUT: Replaces a score with a forfeit', async () => {
            const match = await createSingleMatch();
            await putScore(match.id, 2, 0);

            const response = await putScore(match.id, FORFEIT_RESULT.lose, FORFEIT_RESULT.win);

            expect(response.body).toMatchObject({ score1: null, score2: null, setCount: null, forfeit1: true });
        });

        it('PUT: Replaces a forfeit with a score', async () => {
            const match = await createForfeitMatch();

            const response = await putScore(match.id, 2, 0);

            expect(response.statusCode).toBe(200);
            expect(response.body).toMatchObject({ score1: 2, score2: 0, forfeit1: false, forfeit2: false });
        });

        it('PUT: Clears a forfeit and puts the match back before playing', async () => {
            const match = await createSingleMatch();
            await putScore(match.id, FORFEIT_RESULT.win, FORFEIT_RESULT.lose);

            const response = await putScore(match.id, '', '');

            expect(response.body).toMatchObject({ forfeit1: false, forfeit2: false, status: MATCH_STATUS.before });
        });

        it('PUT: Returns 400 when finishing a forfeit match by status', async () => {
            const match = await createForfeitMatch();

            const response = await putStatus(match.id, MATCH_STATUS.finished);

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.forfeitSaveRequired);
        });
    });

    describe('status', () => {
        it('PUT: Starts a match', async () => {
            const match = await createSingleMatch();

            const response = await putStatus(match.id, MATCH_STATUS.playing);

            expect(response.statusCode).toBe(200);
            expect(response.body.status).toBe(MATCH_STATUS.playing);
        });

        it('PUT: Returns 400 for an unknown status', async () => {
            const match = await createSingleMatch();

            const response = await putStatus(match.id, 'unknown');

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.invalidMatchStatus);
        });

        it('PUT: Returns 400 when finishing without a score', async () => {
            const match = await createSingleMatch();

            const response = await putStatus(match.id, MATCH_STATUS.finished);

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.scoreRequiredToFinish);
        });

        it('PUT: Returns 400 when a player has an unfinished match in an earlier round', async () => {
            const [, laterMatch] = await createRounds(2, [
                [{ tableNo: 1, playerIndexes: [0, 1] }],
                [{ tableNo: 1, playerIndexes: [0, 2] }],
            ]);

            const response = await putStatus(laterMatch.id, MATCH_STATUS.playing);

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.previousMatchNotFinished);
        });

        it('PUT: Moves to a table nobody holds in the round when its table is in use', async () => {
            const [, laterMatch] = await createRounds(2, [
                [{ tableNo: 1, playerIndexes: [0, 1], status: MATCH_STATUS.playing }],
                [{ tableNo: 1, playerIndexes: [2, 3] }],
            ]);

            const response = await putStatus(laterMatch.id, MATCH_STATUS.playing);

            expect(response.statusCode).toBe(200);
            expect(response.body).toMatchObject({ tableNo: 2, status: MATCH_STATUS.playing });
        });

        it('PUT: Swaps tables with a match before playing in the same round', async () => {
            const [, laterMatch, holder] = await createRounds(2, [
                [{ tableNo: 1, playerIndexes: [0, 1], status: MATCH_STATUS.playing }],
                [
                    { tableNo: 1, playerIndexes: [2, 3] },
                    { tableNo: 2, playerIndexes: [4, 5] },
                ],
            ]);

            const response = await putStatus(laterMatch.id, MATCH_STATUS.playing);

            expect(response.statusCode).toBe(200);
            expect(response.body.tableNo).toBe(2);
            expect(await tableNoOf(holder.id)).toBe(1);
        });

        it('PUT: Swaps tables with a finished match in the same round', async () => {
            const [, laterMatch, holder] = await createRounds(2, [
                [{ tableNo: 1, playerIndexes: [0, 1], status: MATCH_STATUS.playing }],
                [
                    { tableNo: 1, playerIndexes: [2, 3] },
                    { tableNo: 2, playerIndexes: [4, 5], score1: 2, score2: 0, status: MATCH_STATUS.finished },
                ],
            ]);

            const response = await putStatus(laterMatch.id, MATCH_STATUS.playing);

            expect(response.statusCode).toBe(200);
            expect(response.body.tableNo).toBe(2);
            expect(await tableNoOf(holder.id)).toBe(1);
        });

        it('PUT: Prefers a table nobody holds over swapping', async () => {
            const [, laterMatch, holder] = await createRounds(3, [
                [{ tableNo: 1, playerIndexes: [0, 1], status: MATCH_STATUS.playing }],
                [
                    { tableNo: 1, playerIndexes: [2, 3] },
                    { tableNo: 2, playerIndexes: [4, 5] },
                ],
            ]);

            const response = await putStatus(laterMatch.id, MATCH_STATUS.playing);

            expect(response.body.tableNo).toBe(3);
            expect(await tableNoOf(holder.id)).toBe(2);
        });

        it('PUT: Returns 400 when no table is free', async () => {
            const [, laterMatch] = await createRounds(1, [
                [{ tableNo: 1, playerIndexes: [0, 1], status: MATCH_STATUS.playing }],
                [{ tableNo: 1, playerIndexes: [2, 3] }],
            ]);

            const response = await putStatus(laterMatch.id, MATCH_STATUS.playing);

            expect(response.statusCode).toBe(400);
            expect(response.body.message).toBe(MESSAGES.noFreeTable);
        });
    });
});
