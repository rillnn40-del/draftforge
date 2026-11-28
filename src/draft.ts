import type { Champion, Game, Role, Series, Side, TeamKey, TeamProfile } from './types';
import { ROLES, other } from './types';

export type ActionType = 'ban' | 'pick';
export interface Step {
  side: Side;
  type: ActionType;
  slot: number; // 0-4 index within this side's bans or picks
  phase: 'Ban phase 1' | 'Pick phase 1' | 'Ban phase 2' | 'Pick phase 2';
}

// Standard tournament draft: 3 bans each, 6 picks (B R R B B R), 2 bans each (R B R B), 4 picks (R B B R).
const ORDER: [Side, ActionType, Step['phase']][] = [
  ['blue', 'ban', 'Ban phase 1'], ['red', 'ban', 'Ban phase 1'],
  ['blue', 'ban', 'Ban phase 1'], ['red', 'ban', 'Ban phase 1'],
  ['blue', 'ban', 'Ban phase 1'], ['red', 'ban', 'Ban phase 1'],
  ['blue', 'pick', 'Pick phase 1'], ['red', 'pick', 'Pick phase 1'], ['red', 'pick', 'Pick phase 1'],
  ['blue', 'pick', 'Pick phase 1'], ['blue', 'pick', 'Pick phase 1'], ['red', 'pick', 'Pick phase 1'],
  ['red', 'ban', 'Ban phase 2'], ['blue', 'ban', 'Ban phase 2'],
  ['red', 'ban', 'Ban phase 2'], ['blue', 'ban', 'Ban phase 2'],
  ['red', 'pick', 'Pick phase 2'], ['blue', 'pick', 'Pick phase 2'],
  ['blue', 'pick', 'Pick phase 2'], ['red', 'pick', 'Pick phase 2'],
];

export const STEPS: Step[] = (() => {
  const count = { blue: { ban: 0, pick: 0 }, red: { ban: 0, pick: 0 } };
  return ORDER.map(([side, type, phase]) => ({ side, type, phase, slot: count[side][type]++ }));
})();
export const TOTAL_STEPS = STEPS.length;

export const teamOnSide = (g: Game, side: Side): TeamKey => (side === 'blue' ? g.blue : other(g.blue));
export const sideOfTeam = (g: Game, t: TeamKey): Side => (g.blue === t ? 'blue' : 'red');

export interface GameView {
  bans: Record<Side, (string | null | undefined)[]>; // undefined = not yet, null = no ban
  picks: Record<Side, (string | undefined)[]>;
  step: Step | null;
  stepIndex: number;
  complete: boolean;
}

export function viewGame(g: Game): GameView {
  const bans: GameView['bans'] = { blue: Array(5).fill(undefined), red: Array(5).fill(undefined) };
  const picks: GameView['picks'] = { blue: Array(5).fill(undefined), red: Array(5).fill(undefined) };
  g.actions.forEach((a, i) => {
    const s = STEPS[i];
    if (s.type === 'ban') bans[s.side][s.slot] = a;
    else picks[s.side][s.slot] = a ?? undefined;
  });
  const stepIndex = g.actions.length;
  return { bans, picks, step: STEPS[stepIndex] ?? null, stepIndex, complete: stepIndex >= TOTAL_STEPS };
}

export const picksOf = (g: Game, t: TeamKey): string[] =>
  viewGame(g).picks[sideOfTeam(g, t)].filter((x): x is string => !!x);

export const winsNeeded = (s: Series) => Math.ceil(s.format / 2);

export function score(s: Series): Record<TeamKey, number> {
  const r = { A: 0, B: 0 };
  s.games.forEach((g) => g.winner && r[g.winner]++);
  return r;
}

export function seriesWinner(s: Series): TeamKey | null {
  const sc = score(s);
  const need = winsNeeded(s);
  return sc.A >= need ? 'A' : sc.B >= need ? 'B' : null;
}

export interface LockInfo { game: number; team: TeamKey }

/** Fearless: every champion picked in an earlier game of the series is locked for both teams. */
export function fearlessLocks(s: Series, gameIndex: number): Map<string, LockInfo> {
  const m = new Map<string, LockInfo>();
  if (!s.fearless) return m;
  s.games.slice(0, gameIndex).forEach((g, gi) => {
    (['A', 'B'] as TeamKey[]).forEach((t) => picksOf(g, t).forEach((c) => m.set(c, { game: gi + 1, team: t })));
  });
  return m;
}

/** Ids already used (picked or banned) in this game. */
export function usedInGame(g: Game): Set<string> {
  return new Set(g.actions.filter((a): a is string => !!a));
}

/** How a team's pick fits a role: 0 = in team pool for that role, 1 = primary role, 2 = secondary role, 6 = off-role. */
export function roleCost(champ: Champion | undefined, id: string, role: Role, team: TeamProfile): number {
  if (team.pools[role]?.includes(id)) return 0;
  if (!champ) return 6;
  const i = champ.roles.indexOf(role);
  return i === 0 ? 1 : i > 0 ? 2 : 6;
}

/** Best distinct role assignment for up to 5 picks (brute force over role permutations). */
export function assignRoles(picks: string[], team: TeamProfile, champs: Map<string, Champion>): Role[] {
  let best: Role[] = [];
  let bestCost = Infinity;
  const rec = (i: number, used: Role[], cost: number) => {
    if (cost >= bestCost) return;
    if (i === picks.length) {
      bestCost = cost;
      best = [...used];
      return;
    }
    for (const r of ROLES) {
      if (used.includes(r)) continue;
      // small tiebreak so earlier picks keep their primary role
      rec(i + 1, [...used, r], cost + roleCost(champs.get(picks[i]), picks[i], r, team) + i * 0.001);
    }
  };
  rec(0, [], 0);
  return best;
}

export function openRoles(picks: string[], team: TeamProfile, champs: Map<string, Champion>): Role[] {
  const taken = assignRoles(picks, team, champs);
  return ROLES.filter((r) => !taken.includes(r));
}

export const newGame = (blue: TeamKey): Game => ({ blue, actions: [], winner: null });
