import { MATCH_STATUS, POINTS } from '../../constants';

export type StandingPlayer = { id: string; code: string; name: string; teamName: string | null };
export type StandingMatch = {
    player1Id: string;
    player2Id: string;
    score1: number | null;
    score2: number | null;
    forfeit1: boolean;
    forfeit2: boolean;
    status: string;
};

export type StandingRow = StandingPlayer & {
    rank: number;
    played: number;
    scheduled: number;
    wins: number;
    losses: number;
    forfeitWins: number;
    forfeitLosses: number;
    points: number;
    gamesFor: number;
    gamesAgainst: number;
    diff: number;
};

function pairKey(playerIdA: string, playerIdB: string) {
    return playerIdA < playerIdB ? `${playerIdA}-${playerIdB}` : `${playerIdB}-${playerIdA}`;
}

export function computeStandings(players: StandingPlayer[], matches: StandingMatch[]): StandingRow[] {
    const rows = new Map<string, StandingRow>(
        players.map(player => [
            player.id,
            {
                ...player,
                rank: 0,
                played: 0,
                scheduled: 0,
                wins: 0,
                losses: 0,
                forfeitWins: 0,
                forfeitLosses: 0,
                points: 0,
                gamesFor: 0,
                gamesAgainst: 0,
                diff: 0,
            },
        ])
    );
    const headToHead = new Map<string, string>();

    for (const match of matches) {
        const row1 = rows.get(match.player1Id);
        const row2 = rows.get(match.player2Id);
        if (!row1 || !row2) continue;
        row1.scheduled++;
        row2.scheduled++;
        if (match.forfeit1 || match.forfeit2) {
            if (match.status !== MATCH_STATUS.finished) continue;
            row1.played++;
            row2.played++;
            for (const [row, isForfeit] of [
                [row1, match.forfeit1],
                [row2, match.forfeit2],
            ] as const) {
                if (isForfeit) {
                    row.forfeitLosses++;
                    row.points += POINTS.forfeitLoss;
                } else {
                    row.forfeitWins++;
                    row.points += POINTS.forfeitWin;
                    headToHead.set(pairKey(row1.id, row2.id), row.id);
                }
            }
            continue;
        }
        if (match.score1 === null || match.score2 === null) continue;

        row1.played++;
        row2.played++;
        row1.gamesFor += match.score1;
        row1.gamesAgainst += match.score2;
        row2.gamesFor += match.score2;
        row2.gamesAgainst += match.score1;
        const [winner, loser] = match.score1 > match.score2 ? [row1, row2] : [row2, row1];
        winner.wins++;
        loser.losses++;
        winner.points += POINTS.win;
        loser.points += POINTS.loss;
        headToHead.set(pairKey(row1.id, row2.id), winner.id);
    }

    const standings = [...rows.values()];
    for (const row of standings) row.diff = row.gamesFor - row.gamesAgainst;

    standings.sort((rowA, rowB) => {
        if (rowB.points !== rowA.points) return rowB.points - rowA.points;
        if (rowB.diff !== rowA.diff) return rowB.diff - rowA.diff;
        if (rowB.gamesFor !== rowA.gamesFor) return rowB.gamesFor - rowA.gamesFor;
        const headToHeadWinnerId = headToHead.get(pairKey(rowA.id, rowB.id));
        if (headToHeadWinnerId === rowA.id) return -1;
        if (headToHeadWinnerId === rowB.id) return 1;
        return 0;
    });

    standings.forEach((row, index) => {
        const previous = standings[index - 1];
        const isTie =
            previous &&
            previous.points === row.points &&
            previous.diff === row.diff &&
            previous.gamesFor === row.gamesFor;
        row.rank = isTie ? previous.rank : index + 1;
    });
    return standings;
}
