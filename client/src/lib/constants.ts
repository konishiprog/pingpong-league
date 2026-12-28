export const SET_COUNTS = [3, 5];
export const DEFAULT_SET_COUNT = SET_COUNTS[0];
export const DEFAULT_TABLE_COUNT = 6;

export const MATCH_TYPE = {
  single: "single",
  double: "double",
} as const;
export type MatchType = (typeof MATCH_TYPE)[keyof typeof MATCH_TYPE];
export const MATCH_TYPES = Object.values(MATCH_TYPE);
export const DEFAULT_MATCH_TYPE = MATCH_TYPE.single;
export const MIN_TABLE_COUNT = 1;
export const MIN_SCORE = 0;
export const MEDAL_RANK_COUNT = 3;

export const MATCH_STATUS = {
  before: "before",
  playing: "playing",
  finished: "finished",
} as const;
export type MatchStatus = (typeof MATCH_STATUS)[keyof typeof MATCH_STATUS];
export const MATCH_STATUSES = Object.values(MATCH_STATUS);

export const FORFEIT_RESULT = {
  win: "forfeit-win",
  lose: "forfeit-lose",
} as const;

export function setsToWin(setCount: number) {
  return Math.ceil(setCount / 2);
}
