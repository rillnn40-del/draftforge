import type { Champion } from '../types';
import { rolesFor } from './roles';
import { FALLBACK_CHAMPIONS, FALLBACK_VERSION } from './fallback';

const CDN = 'https://ddragon.leagueoflegends.com';
const CACHE_KEY = 'draftforge.ddragon.v1';

export interface ChampionData {
  version: string;
  champions: Champion[];
  source: 'live' | 'cache' | 'fallback';
}

const imgUrl = (version: string, id: string) => `${CDN}/cdn/${version}/img/champion/${id}.png`;

function build(version: string, raw: [string, string, string[]][], source: ChampionData['source']): ChampionData {
  const champions = raw
    .map(([id, name, tags]) => ({ id, name, tags, img: imgUrl(version, id), roles: rolesFor(id, tags) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { version, champions, source };
}

async function getJson<T>(url: string, ms = 6000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

/** Fetch the latest Data Dragon version + champion list at runtime; fall back to cache, then to the bundled list. */
export async function loadChampions(): Promise<ChampionData> {
  try {
    const versions = await getJson<string[]>(`${CDN}/api/versions.json`);
    const version = versions[0];
    const json = await getJson<{ data: Record<string, { id: string; name: string; tags: string[] }> }>(
      `${CDN}/cdn/${version}/data/en_US/champion.json`,
    );
    const raw = Object.values(json.data).map((c) => [c.id, c.name, c.tags] as [string, string, string[]]);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ version, raw }));
    } catch {
      /* storage full — ignore */
    }
    return build(version, raw, 'live');
  } catch {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached?.version && Array.isArray(cached.raw)) return build(cached.version, cached.raw, 'cache');
    } catch {
      /* ignore */
    }
    return build(FALLBACK_VERSION, FALLBACK_CHAMPIONS, 'fallback');
  }
}
