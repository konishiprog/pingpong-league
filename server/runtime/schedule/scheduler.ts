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
    mixImbalance: number;
    sameTeamEarliness: number;
};

type TeamMix = {
    categoryOf: (pair: Pair) => string;
    isSameTeam: (pair: Pair) => boolean;
    totals: Map<string, number>;
    initialPlayed: Map<string, number>;
};

const UINT32_RANGE = 2 ** 32;
const PLAN_TRIES = 60;
const ROUND_TRIES = 30;
const RESTED = -1;
const SAME_TEAM_DELAY = 1;
const SAME_TEAM_PREFIX = 'same:';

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

const waitingCost = (pair: Pair, table: number, lastTable: number[]) =>
    pair.filter(player => lastTable[player] !== RESTED && lastTable[player] !== table).length;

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

const compareScores = (scoreA: number[], scoreB: number[]) =>
    scoreA.reduce((result, value, index) => result || value - scoreB[index], 0);

function pickRound(
    opponents: Set<number>[],
    played: number[],
    lastTable: number[],
    availableTables: number[],
    blocked: Set<number>,
    teamMix: TeamMix,
    categoryPlayed: Map<string, number>,
    random: () => number
) {
    const playerIndexes = [...played.keys()].filter(player => !blocked.has(player));
    const byPlayed = (indexA: number, indexB: number) => played[indexA] - played[indexB];
    const playedLastRound = (player: number) => lastTable[player] !== RESTED;

    let best = { tabled: [] as TabledPair[], waiting: 0 };
    let bestScore: number[] | null = null;
    for (let attempt = 0; attempt < ROUND_TRIES; attempt++) {
        const busy = new Set<number>();
        const round: Pair[] = [];
        const roundCategoryPlayed = new Map(categoryPlayed);
        const pairCost = (pair: Pair) => {
            const category = teamMix.categoryOf(pair);
            const progress = (roundCategoryPlayed.get(category) ?? 0) / teamMix.totals.get(category)!;
            return progress + (teamMix.isSameTeam(pair) ? SAME_TEAM_DELAY : 0);
        };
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
            const category = teamMix.categoryOf(pair);
            roundCategoryPlayed.set(category, (roundCategoryPlayed.get(category) ?? 0) + 1);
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
    teamMix: TeamMix,
    random: () => number
) {
    const opponents = initialOpponents.map(set => new Set(set));
    const categoryPlayed = new Map(teamMix.initialPlayed);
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
        mixImbalance: 0,
        sameTeamEarliness: 0,
    };
    const crossCategories = [...teamMix.totals.keys()].filter(category => !category.startsWith(SAME_TEAM_PREFIX));

    const applyRound = (tabled: TabledPair[]) => {
        for (const { pair, table } of tabled) {
            const [indexA, indexB] = pair;
            opponents[indexA].delete(indexB);
            opponents[indexB].delete(indexA);
            played[indexA]++;
            played[indexB]++;
            lastTable[indexA] = table;
            lastTable[indexB] = table;
            const category = teamMix.categoryOf(pair);
            categoryPlayed.set(category, (categoryPlayed.get(category) ?? 0) + 1);
        }
        remainingMatches -= tabled.length;
    };

    if (currentRound.freeTables.length > 0) {
        plan.currentRound = pickRound(
            opponents,
            played,
            lastTable,
            currentRound.freeTables,
            currentRound.blocked,
            teamMix,
            categoryPlayed,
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
            teamMix,
            categoryPlayed,
            random
        );
        lastTable = played.map(() => RESTED);
        applyRound(tabled);
        const spread = Math.max(...played) - Math.min(...played);
        plan.maxSpread = Math.max(plan.maxSpread, spread);
        plan.totalSpread += spread;
        plan.totalWaiting += waiting;
        const progresses = crossCategories.map(
            category => (categoryPlayed.get(category) ?? 0) / teamMix.totals.get(category)!
        );
        if (progresses.length > 0) plan.mixImbalance += Math.max(...progresses) - Math.min(...progresses);
        plan.rounds.push(tabled);
    }
    const isSameTeam = teamMix.isSameTeam;

    const roundCount = plan.rounds.length + 1;
    plan.sameTeamEarliness =
        plan.currentRound.filter(({ pair }) => isSameTeam(pair)).length * roundCount +
        plan.rounds.reduce(
            (sum, round, index) => sum + round.filter(({ pair }) => isSameTeam(pair)).length * (roundCount - index - 1),
            0
        );
    return plan;
}

const comparePlans = (planA: Plan, planB: Plan) =>
    planB.currentRound.length - planA.currentRound.length ||
    planA.maxSpread - planB.maxSpread ||
    planA.rounds.length - planB.rounds.length ||
    planA.mixImbalance - planB.mixImbalance ||
    planA.sameTeamEarliness - planB.sameTeamEarliness ||
    planA.totalWaiting - planB.totalWaiting ||
    planA.totalSpread - planB.totalSpread;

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

    const teamKeys = players.map((player, index) => player.teamId ?? `solo-${index}`);
    const isSameTeam = ([indexA, indexB]: Pair) =>
        players[indexA].teamId !== null && players[indexA].teamId === players[indexB].teamId;
    const categoryOf = (pair: Pair) =>
        isSameTeam(pair)
            ? `${SAME_TEAM_PREFIX}${teamKeys[pair[0]]}`
            : pair
                  .map(index => teamKeys[index])
                  .sort()
                  .join('|');
    const totals = new Map<string, number>();
    const initialPlayed = new Map<string, number>();
    for (let indexA = 0; indexA < players.length; indexA++) {
        for (let indexB = indexA + 1; indexB < players.length; indexB++) {
            const category = categoryOf([indexA, indexB]);
            totals.set(category, (totals.get(category) ?? 0) + 1);
            if (!opponents[indexA].has(indexB)) initialPlayed.set(category, (initialPlayed.get(category) ?? 0) + 1);
        }
    }
    const teamMix: TeamMix = { categoryOf, isSameTeam, totals, initialPlayed };

    const random = makeRandom(seed);
    let best: Plan | null = null;
    for (let attempt = 0; attempt < tries; attempt++) {
        const plan = buildPlan(opponents, played, lastTable, tableCount, current, teamMix, random);
        if (!best || comparePlans(plan, best) < 0) best = plan;
    }

    const toMatches = (round: TabledPair[]) =>
        [...round]
            .sort((matchA, matchB) => matchA.table - matchB.table)
            .map(({ pair: [indexA, indexB], table }) => ({
                tableNo: table + 1,
                player1Id: players[indexA].id,
                player2Id: players[indexB].id,
            }));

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
