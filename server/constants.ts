export const SET_COUNTS = [3, 5];
export const DEFAULT_SET_COUNT = SET_COUNTS[0];
export const MATCH_TYPE = { single: 'single', double: 'double' } as const;
export const MATCH_TYPES: string[] = Object.values(MATCH_TYPE);
export const DEFAULT_MATCH_TYPE = MATCH_TYPE.single;
export const PAIR_SEPARATOR = '・';
export const MIN_TABLE_COUNT = 1;
export const MIN_PLAYER_COUNT = 2;
export const MIN_SCORE = 0;
export const MATCH_STATUS = { before: 'before', playing: 'playing', finished: 'finished' } as const;
export const MATCH_STATUSES: string[] = Object.values(MATCH_STATUS);
export const FORFEIT_RESULT = { win: 'forfeit-win', lose: 'forfeit-lose' } as const;
export const FORFEIT_RESULTS: string[] = Object.values(FORFEIT_RESULT);

export const POINTS = { win: 1, loss: 0, forfeitWin: 0.5, forfeitLoss: 0 };

export function setsToWin(setCount: number) {
    return Math.ceil(setCount / 2);
}
