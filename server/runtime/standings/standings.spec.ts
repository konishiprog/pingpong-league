import { computeStandings, type StandingMatch, type StandingPlayer } from './standings';
import { MATCH_STATUS, POINTS } from '../../constants';

function createPlayer(id: string): StandingPlayer {
    return { id, code: id, name: `name-${id}`, teamName: null };
}

function createMatch(
    player1Id: string,
    player2Id: string,
    score1: number | null,
    score2: number | null,
    overrides: Partial<StandingMatch> = {}
): StandingMatch {
    return {
        player1Id,
        player2Id,
        score1,
        score2,
        forfeit1: false,
        forfeit2: false,
        status: score1 === null ? MATCH_STATUS.before : MATCH_STATUS.finished,
        ...overrides,
    };
}

function rowOf(standings: ReturnType<typeof computeStandings>, id: string) {
    return standings.find(row => row.id === id);
}

describe('computeStandings', () => {
    it('counts wins, losses, points and games', () => {
        const standings = computeStandings([createPlayer('a'), createPlayer('b')], [createMatch('a', 'b', 2, 1)]);

        expect(rowOf(standings, 'a')).toMatchObject({
            played: 1,
            wins: 1,
            losses: 0,
            points: POINTS.win,
            gamesFor: 2,
            gamesAgainst: 1,
            diff: 1,
            rank: 1,
        });
        expect(rowOf(standings, 'b')).toMatchObject({ wins: 0, losses: 1, points: POINTS.loss, diff: -1, rank: 2 });
    });

    it('counts unplayed matches only as scheduled', () => {
        const standings = computeStandings([createPlayer('a'), createPlayer('b')], [createMatch('a', 'b', null, null)]);

        expect(rowOf(standings, 'a')).toMatchObject({ scheduled: 1, played: 0, points: 0 });
    });

    it('gives forfeit points without counting games once the forfeit is finished', () => {
        const standings = computeStandings(
            [createPlayer('a'), createPlayer('b')],
            [createMatch('a', 'b', null, null, { forfeit1: true, status: MATCH_STATUS.finished })]
        );

        expect(rowOf(standings, 'a')).toMatchObject({ forfeitLosses: 1, points: POINTS.forfeitLoss, gamesFor: 0 });
        expect(rowOf(standings, 'b')).toMatchObject({ forfeitWins: 1, points: POINTS.forfeitWin, gamesFor: 0 });
    });

    it('ignores a forfeit that is not finished yet', () => {
        const standings = computeStandings(
            [createPlayer('a'), createPlayer('b')],
            [createMatch('a', 'b', null, null, { forfeit1: true, status: MATCH_STATUS.before })]
        );

        expect(rowOf(standings, 'b')).toMatchObject({ played: 0, forfeitWins: 0, points: 0 });
    });

    it('ranks by points first', () => {
        const standings = computeStandings(
            [createPlayer('a'), createPlayer('b'), createPlayer('c')],
            [createMatch('a', 'b', 2, 0), createMatch('c', 'b', 2, 1), createMatch('a', 'c', 1, 2)]
        );

        expect(standings.map(row => row.id)).toEqual(['c', 'a', 'b']);
    });

    it('ranks by game difference when points are tied', () => {
        const standings = computeStandings(
            [createPlayer('a'), createPlayer('b'), createPlayer('c'), createPlayer('d')],
            [createMatch('a', 'c', 2, 0), createMatch('b', 'd', 2, 1)]
        );

        expect(standings.map(row => row.id).slice(0, 2)).toEqual(['a', 'b']);
    });

    it('puts the head-to-head winner first when everything else is tied', () => {
        const standings = computeStandings(
            [createPlayer('a'), createPlayer('b'), createPlayer('c'), createPlayer('d')],
            [createMatch('b', 'a', 2, 1), createMatch('a', 'c', 2, 1), createMatch('b', 'd', 1, 2)]
        );

        expect(standings.findIndex(row => row.id === 'b')).toBeLessThan(standings.findIndex(row => row.id === 'a'));
    });

    it('gives the same rank to fully tied players', () => {
        const standings = computeStandings([createPlayer('a'), createPlayer('b')], []);

        expect(standings.map(row => row.rank)).toEqual([1, 1]);
    });

    it('skips matches with unknown players', () => {
        const standings = computeStandings([createPlayer('a')], [createMatch('a', 'unknown', 2, 0)]);

        expect(rowOf(standings, 'a')).toMatchObject({ scheduled: 0, played: 0 });
    });
});
