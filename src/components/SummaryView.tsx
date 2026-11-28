import type { AppState, Champion, Side, TeamKey } from '../types';
import { ROLES, ROLE_LABEL, other } from '../types';
import { assignRoles, fearlessLocks, picksOf, score, seriesWinner, teamOnSide, viewGame } from '../draft';
import { download } from '../storage';
import { ChampIcon, useChamps } from './common';

const name = (champs: Map<string, Champion>, id: string | null | undefined) => (id ? champs.get(id)?.name ?? id : '—');

function teamStats(state: AppState, champs: Map<string, Champion>, k: TeamKey) {
  const { series, teams } = state;
  const t = teams[k];
  const o = teams[other(k)];
  const used = series.games.flatMap((g) => {
    const p = picksOf(g, k);
    const roles = assignRoles(p, t, champs);
    return p.map((id, i) => ({ id, role: roles[i] }));
  });
  const locksAfter = fearlessLocks(series, series.games.length);
  const remaining = Object.fromEntries(ROLES.map((r) => [r, t.pools[r].filter((id) => !locksAfter.has(id)).length]));
  const denied = new Set<string>();
  series.games.forEach((g) => {
    const v = viewGame(g);
    const side: Side = g.blue === k ? 'blue' : 'red';
    [...v.bans[side], ...v.picks[side]].forEach((id) => id && o.scouting.priority.includes(id) && denied.add(id));
  });
  return { used, remaining, denied: [...denied] };
}

export function toMarkdown(state: AppState, champs: Map<string, Champion>): string {
  const { series, teams } = state;
  const sc = score(series);
  const w = seriesWinner(series);
  const L: string[] = [];
  L.push(`# ${teams.A.name} vs ${teams.B.name}: ${series.title}`);
  L.push('');
  L.push(`**Format:** Bo${series.format}${series.fearless ? ' · Fearless Draft' : ''}  `);
  L.push(`**Score:** ${teams.A.tag} ${sc.A} – ${sc.B} ${teams.B.tag}${w ? ` · Winner: **${teams[w].name}**` : ' · in progress'}`);
  series.games.forEach((g, i) => {
    const v = viewGame(g);
    L.push('', `## Game ${i + 1}${g.winner ? ` · ${teams[g.winner].tag} win` : ''}`, '');
    L.push('| | Blue: ' + teams[teamOnSide(g, 'blue')].name + ' | Red: ' + teams[teamOnSide(g, 'red')].name + ' |');
    L.push('|---|---|---|');
    L.push(`| Bans | ${v.bans.blue.map((b) => name(champs, b)).join(', ')} | ${v.bans.red.map((b) => name(champs, b)).join(', ')} |`);
    const rb = assignRoles(v.picks.blue.filter(Boolean) as string[], teams[teamOnSide(g, 'blue')], champs);
    const rr = assignRoles(v.picks.red.filter(Boolean) as string[], teams[teamOnSide(g, 'red')], champs);
    for (let p = 0; p < 5; p++) {
      const b = v.picks.blue[p];
      const r = v.picks.red[p];
      L.push(`| Pick ${p + 1} | ${b ? `${name(champs, b)} (${rb[p]})` : '—'} | ${r ? `${name(champs, r)} (${rr[p]})` : '—'} |`);
    }
  });
  if (series.fearless) {
    L.push('', '## Fearless pool usage', '');
    (['A', 'B'] as TeamKey[]).forEach((k) => {
      const st = teamStats(state, champs, k);
      L.push(`**${teams[k].name}** used: ${st.used.map((u) => `${name(champs, u.id)} (${u.role})`).join(', ') || '—'}  `);
      L.push(`Pool left: ${ROLES.map((r) => `${r} ${st.remaining[r]}`).join(' · ')}  `);
      L.push(`Opponent priority denied: ${st.denied.map((d) => name(champs, d)).join(', ') || '—'}`, '');
    });
  }
  L.push('', '_Generated with DraftForge. Champion data from Riot Games Data Dragon. DraftForge is not endorsed by Riot Games._');
  return L.join('\n');
}

export function SummaryView({ state }: { state: AppState }) {
  const champs = useChamps();
  const { series, teams } = state;
  const sc = score(series);
  const w = seriesWinner(series);
  const slug = `${teams.A.tag}-vs-${teams.B.tag}`.toLowerCase();

  return (
    <div className="summary" data-testid="summary">
      <div className="toolbar">
        <div>
          <h1>Series summary</h1>
          <p className="muted">Bo{series.format}{series.fearless ? ' · Fearless Draft' : ''} · {series.games.length} game{series.games.length > 1 ? 's' : ''} drafted</p>
        </div>
        <div className="row no-print">
          <button className="btn" onClick={() => download(`${slug}-series.md`, toMarkdown(state, champs), 'text/markdown')} data-testid="export-md">Export Markdown</button>
          <button className="btn" onClick={() => download(`${slug}-series.json`, JSON.stringify(state, null, 2))}>Export JSON</button>
          <button className="btn primary" onClick={() => window.print()}>Print / PDF</button>
        </div>
      </div>

      <div className="scoreboard">
        <div className={`sb-team ${w === 'A' ? 'won' : ''}`}>{teams.A.name}<span>{teams.A.tag}</span></div>
        <div className="sb-score">{sc.A}<i>–</i>{sc.B}</div>
        <div className={`sb-team right ${w === 'B' ? 'won' : ''}`}>{teams.B.name}<span>{teams.B.tag}</span></div>
      </div>

      <div className="games">
        {series.games.map((g, i) => {
          const v = viewGame(g);
          return (
            <div className="game-card" key={i}>
              <div className="game-head">
                <b>Game {i + 1}</b>
                {g.winner ? <span className="win-badge">{teams[g.winner].tag} win</span> : <span className="muted">in progress</span>}
              </div>
              {(['blue', 'red'] as Side[]).map((side) => {
                const tk = teamOnSide(g, side);
                const picks = v.picks[side].filter(Boolean) as string[];
                const roles = assignRoles(picks, teams[tk], champs);
                return (
                  <div className={`gc-side ${side}`} key={side}>
                    <div className="gc-team"><span className={`pill ${side}`}>{side.toUpperCase()}</span> {teams[tk].tag}</div>
                    <div className="gc-bans">
                      {v.bans[side].map((b, j) => (b ? <ChampIcon key={j} id={b} size={24} className="banned" /> : <span key={j} className="noban sm">—</span>))}
                    </div>
                    <div className="gc-picks">
                      {picks.map((p, j) => (
                        <div key={p} className="gc-pick"><ChampIcon id={p} size={34} /><span>{roles[j]}</span></div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {series.fearless && (
        <div className="usage">
          {(['A', 'B'] as TeamKey[]).map((k) => {
            const st = teamStats(state, champs, k);
            return (
              <div className="usage-card" key={k}>
                <div className="panel-title">{teams[k].name}: Fearless usage</div>
                <div className="usage-row">
                  {ROLES.map((r) => (
                    <div key={r} className="usage-role">
                      <span className="role-tag">{r}</span>
                      <div className="usage-icons">
                        {st.used.filter((u) => u.role === r).map((u) => <ChampIcon key={u.id} id={u.id} size={26} />)}
                      </div>
                      <span className={`left ${st.remaining[r] <= 2 ? 'warn' : ''}`}>{st.remaining[r]} left in {ROLE_LABEL[r]} pool</span>
                    </div>
                  ))}
                </div>
                <div className="muted small">Denied {teams[other(k)].tag} priority: {st.denied.map((d) => name(champs, d)).join(', ') || 'none'}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
