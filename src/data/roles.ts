import type { Role } from '../types';

/**
 * Approximate competitive role map (primary role first), keyed by Data Dragon champion id.
 * Data Dragon has no lane data, so this is bundled and hand-maintained.
 * Champions missing here fall back to a guess from their Data Dragon class tags,
 * and a team's own pool assignment always overrides it.
 */
const RAW = `Aatrox:TOP Ahri:MID Akali:MID,TOP Akshan:MID,BOT Alistar:SUP Ambessa:TOP,JGL Amumu:JGL,SUP
Anivia:MID Annie:MID,SUP Aphelios:BOT Ashe:BOT,SUP AurelionSol:MID Aurora:MID,TOP Azir:MID Bard:SUP
Belveth:JGL Blitzcrank:SUP Brand:SUP,MID,JGL Braum:SUP Briar:JGL Caitlyn:BOT Camille:TOP
Cassiopeia:MID,TOP Chogath:TOP,MID Corki:MID,BOT Darius:TOP Diana:JGL,MID DrMundo:TOP,JGL Draven:BOT
Ekko:MID,JGL Elise:JGL Evelynn:JGL Ezreal:BOT Fiddlesticks:JGL Fiora:TOP Fizz:MID Galio:MID,SUP
Gangplank:TOP Garen:TOP Gnar:TOP Gragas:JGL,TOP,SUP Graves:JGL Gwen:TOP,JGL Hecarim:JGL
Heimerdinger:MID,SUP,TOP Hwei:MID,SUP Illaoi:TOP Irelia:TOP,MID Ivern:JGL Janna:SUP JarvanIV:JGL
Jax:TOP,JGL Jayce:TOP,MID Jhin:BOT Jinx:BOT KSante:TOP Kaisa:BOT Kalista:BOT Karma:SUP,MID
Karthus:JGL Kassadin:MID Katarina:MID Kayle:TOP,MID Kayn:JGL Kennen:TOP Khazix:JGL Kindred:JGL
Kled:TOP KogMaw:BOT Leblanc:MID LeeSin:JGL Leona:SUP Lillia:JGL Lissandra:MID Lucian:BOT,MID Lulu:SUP
Lux:SUP,MID Malphite:TOP Malzahar:MID Maokai:JGL,SUP,TOP MasterYi:JGL Mel:MID,SUP Milio:SUP
MissFortune:BOT MonkeyKing:JGL,TOP Mordekaiser:TOP Morgana:SUP Naafiri:MID Nami:SUP Nasus:TOP
Nautilus:SUP Neeko:MID,SUP Nidalee:JGL Nilah:BOT Nocturne:JGL Nunu:JGL Olaf:JGL,TOP Orianna:MID
Ornn:TOP Pantheon:SUP,TOP,JGL Poppy:JGL,SUP,TOP Pyke:SUP Qiyana:MID,JGL Quinn:TOP Rakan:SUP Rammus:JGL
RekSai:JGL Rell:SUP Renata:SUP Renekton:TOP Rengar:JGL,TOP Riven:TOP Rumble:TOP Ryze:MID,TOP
Samira:BOT Sejuani:JGL Senna:SUP,BOT Seraphine:SUP,BOT,MID Sett:TOP,SUP Shaco:JGL Shen:TOP Shyvana:JGL
Singed:TOP Sion:TOP Sivir:BOT Skarner:JGL,TOP Smolder:BOT Sona:SUP Soraka:SUP Swain:SUP,MID
Sylas:MID,JGL Syndra:MID TahmKench:SUP,TOP Taliyah:MID,JGL Talon:MID,JGL Taric:SUP Teemo:TOP
Thresh:SUP Tristana:BOT,MID Trundle:JGL,TOP Tryndamere:TOP TwistedFate:MID Twitch:BOT Udyr:JGL
Urgot:TOP Varus:BOT Vayne:BOT,TOP Veigar:MID Velkoz:SUP,MID Vex:MID Vi:JGL Viego:JGL Viktor:MID
Vladimir:MID,TOP Volibear:JGL,TOP Warwick:JGL,TOP Xayah:BOT Xerath:MID,SUP XinZhao:JGL Yasuo:MID,BOT
Yone:MID,TOP Yorick:TOP Yunara:BOT Yuumi:SUP Zac:JGL Zed:MID Zeri:BOT Ziggs:BOT,MID Zilean:SUP Zoe:MID
Zyra:SUP`;

export const ROLE_MAP: Record<string, Role[]> = Object.fromEntries(
  RAW.split(/\s+/)
    .filter(Boolean)
    .map((entry) => {
      const [id, roles] = entry.split(':');
      return [id, roles.split(',') as Role[]];
    }),
);

const TAG_ROLE: Record<string, Role> = {
  Marksman: 'BOT',
  Support: 'SUP',
  Mage: 'MID',
  Assassin: 'MID',
  Fighter: 'TOP',
  Tank: 'TOP',
};

export function rolesFor(id: string, tags: string[]): Role[] {
  if (ROLE_MAP[id]) return ROLE_MAP[id];
  const guess = tags.map((t) => TAG_ROLE[t]).filter(Boolean) as Role[];
  return guess.length ? Array.from(new Set(guess)) : ['MID'];
}
