import { MIN_PLAYER_COUNT, MIN_TABLE_COUNT } from '../../constants';
import { MESSAGES } from '../messages';

export type SchedulePlayer = { id: string; teamId: string | null };
export type PlayedPair = [string, string];
export type PreviousTables = Map<string, number>;
export type CurrentRound = { busyPlayerIds: string[]; freeTableNos: number[] };

export type ScheduledMatch = { tableNo: number; player1Id: string; player2Id: string };
export type ScheduledRound = { matches: ScheduledMatch[]; restIds: string[] };

export type ScheduleResult = {
    currentRoundMatches: ScheduledMatch[];
    rounds: ScheduledRound[];
    sameTeamMatches: number;
};

type Pair = [number, number];
type TabledPair = { pair: Pair; table: number };

type Plan = {
    currentRound: TabledPair[];
    rounds: TabledPair[][];
    maxSpread: number;
    totalSpread: number;
    totalWaiting: number;
    paceImbalance: number;
};

type TeamPace = {
    teamOf: number[];
    totals: number[][];
    initialPlayed: number[][];
};

const UINT32_RANGE = 2 ** 32;
const PLAN_TRIES = 60;
const ROUND_TRIES = 30;
const RESTED = -1;
const NO_TEAM = 'no-team';

function makeRandom(seed: number) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = state;
        value = Math.imul(value ^ (value >>> 15), value | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
        return ((value ^ (value >>> 14)) >>> 0) / UINT32_RANGE;
    };
}

function shuffle<T>(items: T[], random: () => number): T[] {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(random() * (index + 1));
        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
}

export function validate(playerCount: number, tableCount: number): string | null {
    if (playerCount < MIN_PLAYER_COUNT) return MESSAGES.tooFewPlayers;
    if (tableCount < MIN_TABLE_COUNT) return MESSAGES.tooFewTables;
    return null;
}

function waitingCost(pair: Pair, table: number, lastTable: number[]) {
    return pair.filter(player => lastTable[player] !== RESTED && lastTable[player] !== table).length;
}

function assignTables(round: Pair[], availableTables: number[], lastTable: number[]) {
    const tables = availableTables.slice(0, round.length);
    let improved = true;
    while (improved) {
        improved = false;
        for (let matchIndex = 0; matchIndex < round.length; matchIndex++) {
            for (const table of availableTables) {
                const otherIndex = tables.indexOf(table);
                if (otherIndex === matchIndex) continue;
                const currentTable = tables[matchIndex];
                const before =
                    waitingCost(round[matchIndex], currentTable, lastTable) +
                    (otherIndex >= 0 ? waitingCost(round[otherIndex], table, lastTable) : 0);
                const after =
                    waitingCost(round[matchIndex], table, lastTable) +
                    (otherIndex >= 0 ? waitingCost(round[otherIndex], currentTable, lastTable) : 0);
                if (after < before) {
                    if (otherIndex >= 0) tables[otherIndex] = currentTable;
                    tables[matchIndex] = table;
                    improved = true;
                }
            }
        }
    }
    const tabled = round.map((pair, index) => ({ pair, table: tables[index] }));
    const waiting = tabled.reduce((sum, { pair, table }) => sum + waitingCost(pair, table, lastTable), 0);
    return { tabled, waiting };
}

function paceOf(teamPace: TeamPace, playedVs: number[][], player: number, team: number) {
    return playedVs[player][team] / teamPace.totals[player][team];
}

function pairPace(teamPace: TeamPace, playedVs: number[][], [indexA, indexB]: Pair) {
    return (
        paceOf(teamPace, playedVs, indexA, teamPace.teamOf[indexB]) +
        paceOf(teamPace, playedVs, indexB, teamPace.teamOf[indexA])
    );
}

function addPlayedVs(teamPace: TeamPace, playedVs: number[][], [indexA, indexB]: Pair) {
    playedVs[indexA][teamPace.teamOf[indexB]]++;
    playedVs[indexB][teamPace.teamOf[indexA]]++;
}

function paceGap(teamPace: TeamPace, playedVs: number[][]) {
    return playedVs.reduce((sum, _, player) => {
        const paces = teamPace.totals[player].flatMap((total, team) =>
            total > 0 ? [paceOf(teamPace, playedVs, player, team)] : []
        );
        return paces.length > 1 ? sum + Math.max(...paces) - Math.min(...paces) : sum;
    }, 0);
}

function compareScores(scoreA: number[], scoreB: number[]) {
    return scoreA.reduce((result, value, index) => result || value - scoreB[index], 0);
}

function pickRound(
    opponents: Set<number>[],
    played: number[],
    lastTable: number[],
    availableTables: number[],
    blocked: Set<number>,
    teamPace: TeamPace,
    playedVs: number[][],
    random: () => number
) {
    const playerIndexes = [...played.keys()].filter(player => !blocked.has(player));
    function byPlayed(indexA: number, indexB: number) {
        return played[indexA] - played[indexB];
    }
    function playedLastRound(player: number) {
        return lastTable[player] !== RESTED;
    }

    let best = { tabled: [] as TabledPair[], waiting: 0 };
    let bestScore: number[] | null = null;
    for (let attempt = 0; attempt < ROUND_TRIES; attempt++) {
        const busy = new Set<number>();
        const round: Pair[] = [];
        const roundPlayedVs = playedVs.map(row => [...row]);
        function pairCost(pair: Pair) {
            return pairPace(teamPace, roundPlayedVs, pair);
        }
        let costSum = 0;
        for (const player of shuffle(playerIndexes, random).sort(byPlayed)) {
            if (round.length >= availableTables.length) break;
            if (busy.has(player)) continue;
            const candidates = shuffle(
                [...opponents[player]].filter(opponent => !busy.has(opponent) && !blocked.has(opponent)),
                random
            ).sort(
                (opponentA, opponentB) =>
                    byPlayed(opponentA, opponentB) ||
                    pairCost([player, opponentA]) - pairCost([player, opponentB]) ||
                    Number(playedLastRound(player) && playedLastRound(opponentA)) -
                        Number(playedLastRound(player) && playedLastRound(opponentB))
            );
            if (candidates.length === 0) continue;
            const pair: Pair = [player, candidates[0]];
            costSum += pairCost(pair);
            addPlayedVs(teamPace, roundPlayedVs, pair);
            busy.add(player);
            busy.add(candidates[0]);
            round.push(pair);
        }
        const assigned = assignTables(round, availableTables, lastTable);
        const playedSum = [...busy].reduce((sum, player) => sum + played[player], 0);
        const score = [-round.length, playedSum, costSum, assigned.waiting];
        if (!bestScore || compareScores(score, bestScore) < 0) {
            best = assigned;
            bestScore = score;
        }
    }
    return best;
}

function buildPlan(
    initialOpponents: Set<number>[],
    initialPlayed: number[],
    initialLastTable: number[],
    tableCount: number,
    currentRound: { freeTables: number[]; blocked: Set<number> },
    teamPace: TeamPace,
    random: () => number
) {
    const opponents = initialOpponents.map(set => new Set(set));
    const playedVs = teamPace.initialPlayed.map(row => [...row]);
    const played = [...initialPlayed];
    let lastTable = [...initialLastTable];
    let remainingMatches = opponents.reduce((sum, set) => sum + set.size, 0) / 2;
    const allTables = [...Array(tableCount).keys()];
    const noBlocked = new Set<number>();
    const plan: Plan = {
        currentRound: [],
        rounds: [],
        maxSpread: 0,
        totalSpread: 0,
        totalWaiting: 0,
        paceImbalance: 0,
    };

    function applyRound(tabled: TabledPair[]) {
        for (const { pair, table } of tabled) {
            const [indexA, indexB] = pair;
            opponents[indexA].delete(indexB);
            opponents[indexB].delete(indexA);
            played[indexA]++;
            played[indexB]++;
            lastTable[indexA] = table;
            lastTable[indexB] = table;
            addPlayedVs(teamPace, playedVs, pair);
        }
        remainingMatches -= tabled.length;
    }

    if (currentRound.freeTables.length > 0) {
        plan.currentRound = pickRound(
            opponents,
            played,
            lastTable,
            currentRound.freeTables,
            currentRound.blocked,
            teamPace,
            playedVs,
            random
        ).tabled;
        applyRound(plan.currentRound);
    }

    while (remainingMatches > 0) {
        const { tabled, waiting } = pickRound(
            opponents,
            played,
            lastTable,
            allTables,
            noBlocked,
            teamPace,
            playedVs,
            random
        );
        lastTable = played.map(() => RESTED);
        applyRound(tabled);
        const spread = Math.max(...played) - Math.min(...played);
        plan.maxSpread = Math.max(plan.maxSpread, spread);
        plan.totalSpread += spread;
        plan.totalWaiting += waiting;
        plan.paceImbalance += paceGap(teamPace, playedVs);
        plan.rounds.push(tabled);
    }
    return plan;
}

function comparePlans(planA: Plan, planB: Plan) {
    return (
        planB.currentRound.length - planA.currentRound.length ||
        planA.maxSpread - planB.maxSpread ||
        planA.rounds.length - planB.rounds.length ||
        planA.paceImbalance - planB.paceImbalance ||
        planA.totalWaiting - planB.totalWaiting ||
        planA.totalSpread - planB.totalSpread
    );
}

export function generateSchedule(
    players: SchedulePlayer[],
    tableCount: number,
    playedPairs: PlayedPair[],
    previousTables: PreviousTables = new Map(),
    currentRound: CurrentRound = { busyPlayerIds: [], freeTableNos: [] },
    seed = Date.now(),
    tries = PLAN_TRIES
): ScheduleResult {
    const error = validate(players.length, tableCount);
    if (error) throw new Error(error);

    const indexById = new Map(players.map((player, index) => [player.id, index]));
    const played = players.map(() => 0);
    const opponents = players.map((_, index) => new Set([...players.keys()].filter(other => other !== index)));
    for (const [playerIdA, playerIdB] of playedPairs) {
        const indexA = indexById.get(playerIdA);
        const indexB = indexById.get(playerIdB);
        if (indexA === undefined || indexB === undefined) continue;
        played[indexA]++;
        played[indexB]++;
        opponents[indexA].delete(indexB);
        opponents[indexB].delete(indexA);
    }

    const lastTable = players.map(player =>
        previousTables.has(player.id) ? previousTables.get(player.id)! - 1 : RESTED
    );

    const current = {
        freeTables: currentRound.freeTableNos.map(tableNo => tableNo - 1),
        blocked: new Set(currentRound.busyPlayerIds.map(playerId => indexById.get(playerId)!)),
    };

    function isSameTeam([indexA, indexB]: Pair) {
        return players[indexA].teamId !== null && players[indexA].teamId === players[indexB].teamId;
    }
    const teamKeys = [...new Set(players.map(player => player.teamId ?? NO_TEAM))];
    const teamOf = players.map(player => teamKeys.indexOf(player.teamId ?? NO_TEAM));
    const totals = players.map(() => teamKeys.map(() => 0));
    const initialPlayed = players.map(() => teamKeys.map(() => 0));
    for (let indexA = 0; indexA < players.length; indexA++) {
        for (let indexB = 0; indexB < players.length; indexB++) {
            if (indexA === indexB) continue;
            totals[indexA][teamOf[indexB]]++;
            if (!opponents[indexA].has(indexB)) initialPlayed[indexA][teamOf[indexB]]++;
        }
    }
    const teamPace: TeamPace = { teamOf, totals, initialPlayed };

    const random = makeRandom(seed);
    let best: Plan | null = null;
    for (let attempt = 0; attempt < tries; attempt++) {
        const plan = buildPlan(opponents, played, lastTable, tableCount, current, teamPace, random);
        if (!best || comparePlans(plan, best) < 0) best = plan;
    }

    function toMatches(round: TabledPair[]) {
        return [...round]
            .sort((matchA, matchB) => matchA.table - matchB.table)
            .map(({ pair: [indexA, indexB], table }) => ({
                tableNo: table + 1,
                player1Id: players[indexA].id,
                player2Id: players[indexB].id,
            }));
    }

    return {
        currentRoundMatches: toMatches(best!.currentRound),
        rounds: best!.rounds.map(round => {
            const playing = new Set(round.flatMap(({ pair }) => pair));
            return {
                matches: toMatches(round),
                restIds: players.filter((_, index) => !playing.has(index)).map(player => player.id),
            };
        }),
        sameTeamMatches: [...best!.currentRound, ...best!.rounds.flat()].filter(({ pair }) => isSameTeam(pair)).length,
    };
}
