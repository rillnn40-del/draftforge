export type Role = 'TOP' | 'JGL' | 'MID' | 'BOT' | 'SUP';
export const ROLES: Role[] = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];
export const ROLE_LABEL: Record<Role, string> = {
  TOP: 'Top',
  JGL: 'Jungle',
  MID: 'Mid',
  BOT: 'Bot',
  SUP: 'Support',
};

export interface Champion {
  id: string;
  name: string;
  tags: string[];
  img: string; // full CDN url (may fail offline; UI falls back to initials)
  roles: Role[]; // primary first
}

export type TeamKey = 'A' | 'B';
export type Side = 'blue' | 'red';

export interface Scouting {
  priority: string[]; // champions this team prioritises (ban/deny targets)
  firstPicks: string[]; // champions this team tends to first-pick
  notes: string;
}

export interface TeamProfile {
  name: string;
  tag: string;
  pools: Record<Role, string[]>;
  comfort: string[]; // subset of pools — the comfort picks
  scouting: Scouting;
}

/** One draft. actions[i] is the champion id chosen at step i (null = skipped ban). */
export interface Game {
  blue: TeamKey;
  actions: (string | null)[];
  winner: TeamKey | null;
}

export interface Series {
  title: string;
  format: 3 | 5;
  fearless: boolean;
  games: Game[];
  current: number;
}

export interface AppState {
  version: 1;
  teams: Record<TeamKey, TeamProfile>;
  series: Series;
}

export const other = (t: TeamKey): TeamKey => (t === 'A' ? 'B' : 'A');
