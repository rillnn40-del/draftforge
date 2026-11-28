import type { AppState, Role, TeamProfile } from './types';
import { ROLES } from './types';
import { newGame } from './draft';

const KEY = 'draftforge.state.v1';

const emptyPools = (): Record<Role, string[]> => ({ TOP: [], JGL: [], MID: [], BOT: [], SUP: [] });

export const blankTeam = (name: string, tag: string): TeamProfile => ({
  name,
  tag,
  pools: emptyPools(),
  comfort: [],
  scouting: { priority: [], firstPicks: [], notes: '' },
});

export const newSeries = (format: 3 | 5 = 3, fearless = true): AppState['series'] => ({
  title: 'Scrim block',
  format,
  fearless,
  games: [newGame('A')],
  current: 0,
});

export const defaultState = (): AppState => ({
  version: 1,
  teams: { A: blankTeam('Our Team', 'OUR'), B: blankTeam('Opponent', 'OPP') },
  series: newSeries(),
});

/** Fictional sample teams for demos. */
export const sampleTeams = (): AppState['teams'] => ({
  A: {
    name: 'Skyline Academy',
    tag: 'SKY',
    pools: {
      TOP: ['KSante', 'Rumble', 'Gnar', 'Renekton', 'Jax'],
      JGL: ['Vi', 'Sejuani', 'Maokai', 'Viego'],
      MID: ['Azir', 'Orianna', 'Taliyah', 'Syndra', 'Ahri'],
      BOT: ['Kalista', 'Varus', 'Xayah', 'Ezreal', 'Jhin'],
      SUP: ['Rell', 'Nautilus', 'Rakan', 'Alistar', 'Braum'],
    },
    comfort: ['KSante', 'Vi', 'Azir', 'Kalista', 'Rell'],
    scouting: {
      priority: ['Azir', 'Kalista', 'Vi'],
      firstPicks: ['Azir', 'KSante'],
      notes: 'Our identity: front-to-back teamfights, play for 2nd dragon. Mid prio comes from Azir/Orianna.',
    },
  },
  B: {
    name: 'Ironclad Esports',
    tag: 'IRN',
    pools: {
      TOP: ['Aatrox', 'Gwen', 'Camille', 'Jayce', 'Gragas'],
      JGL: ['LeeSin', 'Nidalee', 'MonkeyKing', 'XinZhao'],
      MID: ['Sylas', 'Corki', 'Ryze', 'Yone', 'Akali'],
      BOT: ['Zeri', 'Jinx', 'Lucian', 'Ashe', 'Kaisa'],
      SUP: ['Thresh', 'Leona', 'Karma', 'Lulu', 'Bard'],
    },
    comfort: ['Aatrox', 'LeeSin', 'Sylas', 'Zeri', 'Thresh'],
    scouting: {
      priority: ['Sylas', 'Corki', 'LeeSin', 'Zeri'],
      firstPicks: ['Corki', 'Aatrox'],
      notes: 'Jungler starts top side and invades around 3:15. Bot lane snowballs early; weak to early mid dives.',
    },
  },
});

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = validate(JSON.parse(raw));
      if (s) return s;
    }
  } catch {
    /* fall through */
  }
  return defaultState();
}

export function save(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');

function validTeam(t: any): t is TeamProfile {
  return (
    t && typeof t.name === 'string' && typeof t.tag === 'string' && t.pools &&
    ROLES.every((r) => isStrArr(t.pools[r])) && isStrArr(t.comfort) && t.scouting &&
    isStrArr(t.scouting.priority) && isStrArr(t.scouting.firstPicks) && typeof t.scouting.notes === 'string'
  );
}

/** Accepts a full app export, or a { teams } export. Returns null if the shape is wrong. */
export function validate(x: any): AppState | null {
  if (!x || typeof x !== 'object' || !x.teams || !validTeam(x.teams.A) || !validTeam(x.teams.B)) return null;
  const s = x.series;
  const seriesOk =
    s && (s.format === 3 || s.format === 5) && typeof s.fearless === 'boolean' && Array.isArray(s.games) &&
    s.games.length > 0 && typeof s.current === 'number' &&
    s.games.every((g: any) => (g.blue === 'A' || g.blue === 'B') && Array.isArray(g.actions));
  return {
    version: 1,
    teams: { A: x.teams.A, B: x.teams.B },
    series: seriesOk ? { title: typeof s.title === 'string' ? s.title : 'Series', ...s } : newSeries(),
  };
}

export function download(filename: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
