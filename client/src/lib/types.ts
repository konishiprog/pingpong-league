import type { MatchStatus, MatchType } from "./constants";

export type ProjectSetting = {
  projectId: string;
  tableCount: number;
  setCount: number;
  matchType: MatchType;
  scheduledAt: string | null;
};

export type Team = { id: string; name: string };

export type Player = {
  id: string;
  code: string;
  name: string;
  teamId: string | null;
  partnerName: string | null;
  partnerTeamId: string | null;
  sortOrder: number;
  withdrawn: boolean;
  team?: Team | null;
  partnerTeam?: Team | null;
};

export type Project = { id: string; name: string; createdAt: string; setting: ProjectSetting | null };

export type ProjectSummary = Project & { playerCount: number };

export type ProjectDetail = Project & { players: Player[] };

export type Match = {
  id: string;
  tableNo: number;
  player1Id: string;
  player2Id: string;
  score1: number | null;
  score2: number | null;
  setCount: number | null;
  forfeit1: boolean;
  forfeit2: boolean;
  status: MatchStatus;
  player1: Player;
  player2: Player;
};

export type Rest = { id: string; playerId: string; player: Player };

export type Round = { id: string; roundNo: number; matches: Match[]; rests: Rest[] };

export type PrintData = { project: ProjectDetail; rounds: Round[]; standings: StandingRow[] };

export type StandingRow = {
  id: string;
  code: string;
  name: string;
  teamName: string | null;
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
