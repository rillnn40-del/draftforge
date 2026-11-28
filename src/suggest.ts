import type { AppState, Champion, Role, TeamKey } from './types';
import { ROLES, ROLE_LABEL, other } from './types';
import { fearlessLocks, openRoles, picksOf, score, teamOnSide, usedInGame, viewGame, winsNeeded } from './draft';

export interface Reason { text: string; pts: number; kind: 'role' | 'pool' | 'scout' | 'fearless' | 'penalty' }
export interface Suggestion { id: string; score: number; reasons: Reason[]; role?: Role }

/**
 * Transparent, rule-based draft suggestions. Every point a champion earns is attached to a
 * human-readable reason so a coach can see exactly why it is ranked where it is.
 * Weights are intentionally simple and listed in the README / DEVPOST.
 */
export const WEIGHTS = {
  pick: { primaryRole: 20, secondaryRole: 12, inPool: 30, comfort: 15, denyPriority: 18, fearlessDeny: 6, flex: 6, scarcity: -10, decider: 5 },
  ban: { priority: 35, oppPool: 15, oppComfort: 12, firstPick: 15, fillsOpen: 12, roleFilled: -15, thinPool: 12, ownPool: -20 },
};

export function suggest(state: AppState, champs: Map<string, Champion>, limit = 8): Suggestion[] {
  const { series, teams } = state;
  const gi = series.current;
  const game = series.games[gi];
  if (!game) return [];
  const view = viewGame(game);
  const step = view.step;
  if (!step || game.winner) return [];

  const actor: TeamKey = teamOnSide(game, step.side);
  const opp = other(actor);
  const T = teams[actor];
  const O = teams[opp];
  const locks = fearlessLocks(series, gi);
  const used = usedInGame(game);
  const available = (id: string) => !locks.has(id) && !used.has(id);

  // Fearless context: how many more games could follow this one?
  const sc = score(series);
  const need = winsNeeded(series);
  const isDecider = sc.A === need - 1 && sc.B === need - 1;
  const futureGames = series.fearless && !isDecider && gi < series.format - 1;

  const poolLeft = (team: TeamKey, role: Role) => teams[team].pools[role].filter(available).length;
  const out: Suggestion[] = [];

  if (step.type === 'pick') {
    const W = WEIGHTS.pick;
    const open = openRoles(picksOf(game, actor), T, champs);
    for (const c of champs.values()) {
      if (!available(c.id)) continue;
      const fit = open.filter((r) => T.pools[r].includes(c.id) || c.roles.includes(r));
      if (!fit.length) continue;
      const reasons: Reason[] = [];
      const poolRole = fit.find((r) => T.pools[r].includes(c.id));
      const role = poolRole ?? fit.find((r) => c.roles[0] === r) ?? fit[0];
      if (c.roles[0] === role) reasons.push({ text: `Fills open ${ROLE_LABEL[role]}`, pts: W.primaryRole, kind: 'role' });
      else if (c.roles.includes(role)) reasons.push({ text: `Can fill open ${ROLE_LABEL[role]}`, pts: W.secondaryRole, kind: 'role' });
      if (poolRole) {
        reasons.push({ text: `In ${T.tag} ${ROLE_LABEL[poolRole]} pool`, pts: W.inPool, kind: 'pool' });
        if (T.comfort.includes(c.id)) reasons.push({ text: 'Comfort pick', pts: W.comfort, kind: 'pool' });
      }
      if (O.scouting.priority.includes(c.id)) {
        reasons.push({ text: `Denies ${O.tag} priority`, pts: W.denyPriority, kind: 'scout' });
        if (futureGames) reasons.push({ text: `Fearless: locks it from ${O.tag} for the series`, pts: W.fearlessDeny, kind: 'fearless' });
      }
      if (fit.length >= 2) reasons.push({ text: `Flex ${fit.map((r) => ROLE_LABEL[r]).join('/')}`, pts: W.flex, kind: 'role' });
      if (poolRole && futureGames) {
        const left = poolLeft(actor, poolRole);
        if (left <= 2) reasons.push({ text: `Fearless: only ${left} ${ROLE_LABEL[poolRole]} left in pool, save it?`, pts: W.scarcity, kind: 'penalty' });
      }
      if (poolRole && series.fearless && isDecider) reasons.push({ text: 'Decider: nothing to save for', pts: W.decider, kind: 'fearless' });
      const total = reasons.reduce((s, r) => s + r.pts, 0);
      if (total > 0) out.push({ id: c.id, score: total, reasons, role });
    }
  } else {
    const W = WEIGHTS.ban;
    const oppOpen = openRoles(picksOf(game, opp), O, champs);
    const phase2 = step.phase === 'Ban phase 2';
    for (const c of champs.values()) {
      if (!available(c.id)) continue;
      const reasons: Reason[] = [];
      const oppRoles = ROLES.filter((r) => O.pools[r].includes(c.id));
      if (O.scouting.priority.includes(c.id)) reasons.push({ text: `${O.tag} priority pick`, pts: W.priority, kind: 'scout' });
      if (oppRoles.length) {
        reasons.push({ text: `In ${O.tag} ${ROLE_LABEL[oppRoles[0]]} pool`, pts: W.oppPool, kind: 'scout' });
        if (O.comfort.includes(c.id)) reasons.push({ text: `${O.tag} comfort`, pts: W.oppComfort, kind: 'scout' });
      }
      if (!phase2 && O.scouting.firstPicks.includes(c.id))
        reasons.push({ text: `${O.tag} first-pick tendency`, pts: W.firstPick, kind: 'scout' });
      if (phase2 && reasons.length) {
        const fits = oppOpen.filter((r) => O.pools[r].includes(c.id) || c.roles.includes(r));
        if (fits.length) reasons.push({ text: `Fits ${O.tag}'s open ${ROLE_LABEL[fits[0]]}`, pts: W.fillsOpen, kind: 'role' });
        else reasons.push({ text: `${O.tag} already filled that role`, pts: W.roleFilled, kind: 'penalty' });
      }
      if (series.fearless && oppRoles.length) {
        const r = oppRoles[0];
        const left = poolLeft(opp, r);
        if (left <= 2) reasons.push({ text: `Fearless: ${O.tag} has ${left} ${ROLE_LABEL[r]} option${left === 1 ? '' : 's'} left`, pts: W.thinPool, kind: 'fearless' });
      }
      if (ROLES.some((r) => T.pools[r].includes(c.id)) && reasons.length)
        reasons.push({ text: `Also in ${T.tag} pool, pick it instead?`, pts: W.ownPool, kind: 'penalty' });
      const total = reasons.reduce((s, r) => s + r.pts, 0);
      if (total > 0) out.push({ id: c.id, score: total, reasons });
    }
  }
  return out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, limit);
}
