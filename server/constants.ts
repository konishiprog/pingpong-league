export const SET_COUNTS = [3, 5];
export const DEFAULT_SET_COUNT = SET_COUNTS[0];
export const MIN_TABLE_COUNT = 1;
export const MIN_PLAYER_COUNT = 2;
export const MIN_SCORE = 0;
export const MATCH_STATUS = { before: 'before', playing: 'playing', finished: 'finished' } as const;
export const MATCH_STATUSES: string[] = Object.values(MATCH_STATUS);

export const POINTS = { win: 1, loss: 0 };

export const setsToWin = (setCount: number) => Math.ceil(setCount / 2);
