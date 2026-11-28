import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AppState, Champion } from './types';
import { loadChampions, type ChampionData } from './data/ddragon';
import { load, newSeries, save } from './storage';
import { score, seriesWinner, viewGame } from './draft';
import { ChampCtx, Logo } from './components/common';
import { DraftView } from './components/DraftView';
import { TeamsView } from './components/TeamsView';
import { SummaryView } from './components/SummaryView';

type Tab = 'draft' | 'teams' | 'summary';

export default function App() {
  const [state, setState] = useState<AppState>(load);
  const [data, setData] = useState<ChampionData | null>(null);
  const [tab, setTab] = useState<Tab>(() => (location.hash.slice(1) as Tab) || 'draft');

  useEffect(() => {
    loadChampions().then(setData);
  }, []);
  useEffect(() => save(state), [state]);
  useEffect(() => {
    history.replaceState(null, '', `#${tab}`);
  }, [tab]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const champs = useMemo(() => new Map<string, Champion>((data?.champions ?? []).map((c) => [c.id, c])), [data]);
  const { series, teams } = state;
  const sc = score(series);
  const winner = seriesWinner(series);

  return (
    <ChampCtx.Provider value={champs}>
      <div className="app">
        <header className="topbar">
          <div className="brand"><Logo /><span>Draft<b>Forge</b></span></div>
          <nav className="tabs">
            {([['draft', 'Draft Board'], ['teams', 'Teams & Scouting'], ['summary', 'Series Summary']] as [Tab, string][]).map(([k, l]) => (
              <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} data-testid={`tab-${k}`}>{l}</button>
            ))}
          </nav>
          <div className="match">
            <span className="m-team">{teams.A.tag}</span>
            <span className="m-score">{sc.A} – {sc.B}</span>
            <span className="m-team">{teams.B.tag}</span>
            {winner && <span className="win-badge">{teams[winner].tag} win</span>}
          </div>
        </header>

        <div className="seriesbar no-print">
          <label>
            Series
            <select value={series.format} data-testid="format"
              onChange={(e) => update((s) => ({ ...s, series: { ...s.series, format: Number(e.target.value) as 3 | 5 } }))}>
              <option value={3}>Best of 3</option>
              <option value={5}>Best of 5</option>
            </select>
          </label>
          <label className="toggle" title="Champions picked in earlier games are locked for both teams">
            <input type="checkbox" checked={series.fearless} data-testid="fearless"
              onChange={(e) => update((s) => ({ ...s, series: { ...s.series, fearless: e.target.checked } }))} />
            <span className="switch" /> Fearless Draft
          </label>
          <div className="game-tabs">
            {Array.from({ length: series.format }, (_, i) => {
              const g = series.games[i];
              const active = i === series.current;
              const status = !g ? 'upcoming' : g.winner ? `${teams[g.winner].tag} W` : viewGame(g).complete ? 'result?' : 'drafting';
              return (
                <button key={i} disabled={!g} className={`gtab ${active ? 'on' : ''} ${g?.winner ? 'done' : ''}`} data-testid={`gtab-${i + 1}`}
                  onClick={() => { update((s) => ({ ...s, series: { ...s.series, current: i } })); setTab('draft'); }}>
                  G{i + 1}<small>{status}</small>
                </button>
              );
            })}
          </div>
          <button className="btn small ghost" data-testid="new-series"
            onClick={() => { if (series.games.every((g) => !g.actions.length) || confirm('Start a new series? The current drafts will be cleared (teams are kept).')) update((s) => ({ ...s, series: newSeries(s.series.format, s.series.fearless) })); setTab('draft'); }}>
            New series
          </button>
        </div>

        <main className="main">
          {!data ? (
            <div className="loading">Loading champion data from Data Dragon…</div>
          ) : tab === 'draft' ? (
            <DraftView state={state} update={update} goSummary={() => setTab('summary')} />
          ) : tab === 'teams' ? (
            <TeamsView state={state} update={update} />
          ) : (
            <SummaryView state={state} />
          )}
        </main>

        <footer className="footer">
          <span>
            Champion data &amp; images: Riot Games Data Dragon {data ? `v${data.version}` : ''}
            {data?.source === 'fallback' ? ' (offline fallback list)' : data?.source === 'cache' ? ' (cached)' : ''}
          </span>
          <span>DraftForge isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.</span>
        </footer>
      </div>
    </ChampCtx.Provider>
  );
}
