import { generateSchedule, validate, type ScheduleResult, type SchedulePlayer } from './scheduler';
import { MESSAGES } from '../messages';

const SEED = 1;

function createPlayers(count: number, teamIds: (string | null)[] = []): SchedulePlayer[] {
    return Array.from({ length: count }, (_, index) => ({
        id: `player-${index + 1}`,
        teamId: teamIds[index] ?? null,
    }));
}

function pairKey(playerIdA: string, playerIdB: string) {
    return [playerIdA, playerIdB].sort().join('-');
}

function allMatches(result: ScheduleResult) {
    return [...result.currentRoundMatches, ...result.rounds.flatMap(round => round.matches)];
}

function expectedPairKeys(players: SchedulePlayer[]) {
    return players.flatMap((playerA, indexA) =>
        players.slice(indexA + 1).map(playerB => pairKey(playerA.id, playerB.id))
    );
}

describe('scheduler', () => {
    describe('validate', () => {
        it('returns an error when there are fewer than 2 players', () => {
            expect(validate(1, 1)).toBe(MESSAGES.tooFewPlayers);
        });

        it('returns an error when there are no tables', () => {
            expect(validate(2, 0)).toBe(MESSAGES.tooFewTables);
        });

        it('returns null for valid counts', () => {
            expect(validate(2, 1)).toBeNull();
        });
    });

    describe('generateSchedule', () => {
        it('throws when the counts are invalid', () => {
            expect(() => generateSchedule(createPlayers(1), 1, [])).toThrow(MESSAGES.tooFewPlayers);
        });

        it.each([2, 3, 4, 7, 8])('schedules every pair exactly once for %i players', playerCount => {
            const players = createPlayers(playerCount);
            const result = generateSchedule(players, 2, [], new Map(), undefined, SEED);
            const pairKeys = allMatches(result).map(match => pairKey(match.player1Id, match.player2Id));

            expect(pairKeys.sort()).toEqual(expectedPairKeys(players).sort());
        });

        it('does not put a player in two matches of the same round', () => {
            const result = generateSchedule(createPlayers(8), 3, [], new Map(), undefined, SEED);

            for (const round of result.rounds) {
                const playerIds = round.matches.flatMap(match => [match.player1Id, match.player2Id]);
                expect(new Set(playerIds).size).toBe(playerIds.length);
            }
        });

        it('uses each table at most once per round within the table count', () => {
            const tableCount = 3;
            const result = generateSchedule(createPlayers(8), tableCount, [], new Map(), undefined, SEED);

            for (const round of result.rounds) {
                const tableNos = round.matches.map(match => match.tableNo);
                expect(new Set(tableNos).size).toBe(tableNos.length);
                expect(tableNos.every(tableNo => tableNo >= 1 && tableNo <= tableCount)).toBe(true);
            }
        });

        it('lists every player who does not play as resting', () => {
            const players = createPlayers(5);
            const result = generateSchedule(players, 2, [], new Map(), undefined, SEED);

            for (const round of result.rounds) {
                const playingIds = round.matches.flatMap(match => [match.player1Id, match.player2Id]);
                expect([...playingIds, ...round.restIds].sort()).toEqual(players.map(player => player.id).sort());
            }
        });

        it('does not schedule pairs that have already played', () => {
            const players = createPlayers(4);
            const result = generateSchedule(players, 2, [['player-1', 'player-2']], new Map(), undefined, SEED);
            const pairKeys = allMatches(result).map(match => pairKey(match.player1Id, match.player2Id));

            expect(pairKeys).not.toContain(pairKey('player-1', 'player-2'));
            expect(pairKeys).toHaveLength(expectedPairKeys(players).length - 1);
        });

        it('fills only free tables with free players in the current round', () => {
            const result = generateSchedule(
                createPlayers(6),
                3,
                [['player-1', 'player-2']],
                new Map([
                    ['player-1', 1],
                    ['player-2', 1],
                ]),
                { busyPlayerIds: ['player-1', 'player-2'], freeTableNos: [2, 3] },
                SEED
            );

            expect(result.currentRoundMatches).toHaveLength(2);
            for (const match of result.currentRoundMatches) {
                expect([2, 3]).toContain(match.tableNo);
                expect(['player-1', 'player-2']).not.toContain(match.player1Id);
                expect(['player-1', 'player-2']).not.toContain(match.player2Id);
            }
        });

        it('returns the same schedule for the same seed', () => {
            const players = createPlayers(6);

            expect(generateSchedule(players, 2, [], new Map(), undefined, SEED)).toEqual(
                generateSchedule(players, 2, [], new Map(), undefined, SEED)
            );
        });

        it('counts matches between players of the same team', () => {
            const players = createPlayers(4, ['team-a', 'team-a', 'team-b', null]);
            const result = generateSchedule(players, 2, [], new Map(), undefined, SEED);

            expect(result.sameTeamMatches).toBe(1);
        });
    });
});
