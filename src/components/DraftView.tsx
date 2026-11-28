import { useEffect, useMemo, useState } from 'react';
import type { AppState, Role, Side, TeamKey } from '../types';
import { ROLES, ROLE_LABEL, other } from '../types';
import {
  STEPS, TOTAL_STEPS, assignRoles, fearlessLocks, newGame, score, seriesWinner, sideOfTeam, teamOnSide, usedInGame, viewGame,
} from '../draft';
import { suggest } from '../suggest';
import { ChampIcon, LockIcon, useChamps } from './common';

type Update = (fn: (s: AppState) => AppState) => void;

export function DraftView({ state, update, goSummary }: { state: AppState; update: Update; goSummary: () => void }) {
  const champs = useChamps();
  const { series, teams } = state;
  const gi = series.current;
  const game = series.games[gi];
  const view = viewGame(game);
  const editable = gi === series.games.length - 1;
  const locks = useMemo(() => fearlessLocks(series, gi), [series, gi]);
  const used = usedInGame(game);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');
  const winner = seriesWinner(series);
  const sc = score(series);

  const setGame = (fn: (g: typeof game) => typeof game) =>
    update((s) => ({ ...s, series: { ...s.series, games: s.series.games.map((g, i) => (i === gi ? fn(g) : g)) } }));

  const act = (id: string | null) => {
    if (!editable || !view.step || game.winner) return;
    if (id && (locks.has(id) || used.has(id))) return;
    setGame((g) => ({ ...g, actions: [...g.actions, id] }));
  };
  const undo = () => {
    if (!editable) return;
    if (game.winner) setGame((g) => ({ ...g, winner: null }));
    else if (game.actions.length) setGame((g) => ({ ...g, actions: g.actions.slice(0, -1) }));
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const suggestions = useMemo(() => (editable ? suggest(state, champs, 7) : []), [state, champs, editable]);
  const maxScore = suggestions[0]?.score ?? 1;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/[^a-z]/g, '');
    return [...champs.values()].filter(
      (c) =>
        (roleFilter === 'ALL' || c.roles.includes(roleFilter)) &&
        (!s || c.name.toLowerCase().replace(/[^a-z]/g, '').includes(s)),
    );
  }, [champs, q, roleFilter]);

  const step = view.step;
  const actorTeam = step ? teamOnSide(game, step.side) : null;

  const SideCol = ({ side }: { side: Side }) => {
    const tk = teamOnSide(game, side);
    const t = teams[tk];
    const picks = view.picks[side];
    const roles = assignRoles(picks.filter((x): x is string => !!x), t, champs);
    let ri = 0;
    return (
      <div className={`side-col ${side}`} data-testid={`side-${side}`}>
        <div className="side-head">
          <div>
            <div className="side-label">{side === 'blue' ? 'Blue side' : 'Red side'}</div>
            <div className="team-name">{t.name}</div>
          </div>
          <div className="team-wins" title="Series wins">{sc[tk]}</div>
        </div>
        <div className="bans">
          {view.bans[side].map((b, i) => {
            const active = step?.type === 'ban' && step.side === side && step.slot === i && editable && !game.winner;
            return (
              <div key={i} className={`ban-slot ${active ? 'active' : ''}`}>
                {b ? <ChampIcon id={b} size={34} className="banned" /> : b === null ? <span className="noban">—</span> : null}
              </div>
            );
          })}
        </div>
        <div className="picks">
          {picks.map((p, i) => {
            const active = step?.type === 'pick' && step.side === side && step.slot === i && editable && !game.winner;
            const role = p ? roles[ri++] : undefined;
            return (
              <div key={i} className={`pick-slot ${active ? 'active' : ''} ${p ? 'filled' : ''}`}>
                {p ? (
                  <>
                    <ChampIcon id={p} size={56} />
                    <div className="pick-meta">
                      <div className="pick-name">{champs.get(p)?.name ?? p}</div>
                      <div className="pick-role">{role ? ROLE_LABEL[role] : ''}</div>
                    </div>
                  </>
                ) : (
                  <div className="pick-empty">{active ? 'Picking…' : `Pick ${i + 1}`}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const lockList = [...locks.entries()];

  return (
    <div className="draft">
      {SideCol({ side: "blue" })}
      <div className="center">
        <div className={`turn ${step && !game.winner ? step.side : 'done'}`} data-testid="turn-banner">
          {!editable ? (
            <div className="turn-main">
              Viewing Game {gi + 1} (read-only)
              <button className="btn small" onClick={() => update((s) => ({ ...s, series: { ...s.series, current: s.series.games.length - 1 } }))}>
                Back to Game {series.games.length}
              </button>
            </div>
          ) : step ? (
            <>
              <div className="turn-main">
                <span className={`pill ${step.side}`}>{step.side.toUpperCase()}</span>
                <b>{teams[actorTeam!].tag}</b>&nbsp;{step.type === 'ban' ? 'bans' : 'picks'}
                <span className="muted">&nbsp;· {step.phase} · {step.type === 'ban' ? 'Ban' : 'Pick'} {step.slot + 1} of 5</span>
              </div>
              <div className="turn-tools">
                <span className="muted">Step {view.stepIndex + 1}/{TOTAL_STEPS}</span>
                {step.type === 'ban' && <button className="btn small ghost" onClick={() => act(null)}>No ban</button>}
                <button className="btn small" onClick={undo} disabled={!game.actions.length} data-testid="undo">↶ Undo</button>
              </div>
            </>
          ) : (
            <>
              <div className="turn-main">Draft complete{game.winner ? ` · ${teams[game.winner].tag} won Game ${gi + 1}` : ''}</div>
              <div className="turn-tools">
                <button className="btn small" onClick={undo} data-testid="undo">↶ Undo</button>
              </div>
            </>
          )}
          <div className="steps">
            {STEPS.map((s, i) => (
              <span key={i} className={`dot ${s.side} ${s.type} ${i < view.stepIndex ? 'done' : ''} ${i === view.stepIndex ? 'now' : ''}`} />
            ))}
          </div>
        </div>

        {series.fearless && gi > 0 && (
          <div className="locks" data-testid="fearless-locks">
            <span className="locks-title"><LockIcon /> Fearless locked · {lockList.length}</span>
            <div className="locks-icons">
              {lockList.map(([id, info]) => (
                <ChampIcon key={id} id={id} size={28} className="locked" badge={`G${info.game}`}
                  title={`${champs.get(id)?.name ?? id}: picked by ${teams[info.team].tag} in Game ${info.game}`} />
              ))}
            </div>
          </div>
        )}

        {view.complete && editable ? (
          <ResultPanel state={state} update={update} goSummary={goSummary} winner={winner} />
        ) : (
          <div className="work">
            <div className="grid-panel">
              <div className="grid-tools">
                <input className="search" placeholder="Search champion…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="search" />
                <div className="role-filter">
                  {(['ALL', ...ROLES] as const).map((r) => (
                    <button key={r} className={roleFilter === r ? 'on' : ''} onClick={() => setRoleFilter(r)}>
                      {r === 'ALL' ? 'All' : r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid" data-testid="champ-grid">
                {list.map((c) => {
                  const lock = locks.get(c.id);
                  const taken = used.has(c.id);
                  const disabled = !!lock || taken || !editable || !step;
                  return (
                    <button key={c.id} className={`tile ${lock ? 'is-locked' : ''} ${taken ? 'is-taken' : ''}`} disabled={disabled}
                      onClick={() => act(c.id)} data-champ={c.id}
                      title={lock ? `${c.name}: Fearless locked (picked by ${teams[lock.team].tag} in G${lock.game})` : c.name}>
                      <ChampIcon id={c.id} size={50} badge={lock ? `G${lock.game}` : undefined} />
                      <span className="tile-name">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="suggest-panel" data-testid="suggestions">
              <div className="panel-title">
                {step && editable ? (
                  <>Suggested {step.type === 'ban' ? 'bans' : 'picks'} for <b>{teams[actorTeam!].tag}</b></>
                ) : 'Suggestions'}
              </div>
              {suggestions.length === 0 && (
                <div className="empty">
                  {editable ? 'Add team pools and scouting notes in Teams & Scouting to get ranked suggestions.' : '—'}
                </div>
              )}
              {suggestions.map((sg) => (
                <button key={sg.id} className="sugg" onClick={() => act(sg.id)} data-sugg={sg.id}>
                  <ChampIcon id={sg.id} size={38} />
                  <div className="sugg-body">
                    <div className="sugg-head">
                      <span className="sugg-name">{champs.get(sg.id)?.name ?? sg.id}</span>
                      {sg.role && <span className="role-tag">{sg.role}</span>}
                      <span className="sugg-score">{sg.score}</span>
                    </div>
                    <div className="bar"><span style={{ width: `${Math.max(8, (sg.score / maxScore) * 100)}%` }} /></div>
                    <div className="reasons">
                      {sg.reasons.map((r, i) => (
                        <span key={i} className={`reason ${r.kind}`}>{r.pts > 0 ? '+' : ''}{r.pts} {r.text}</span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {SideCol({ side: "red" })}
    </div>
  );
}

function ResultPanel({ state, update, goSummary, winner }: { state: AppState; update: Update; goSummary: () => void; winner: TeamKey | null }) {
  const { series, teams } = state;
  const gi = series.current;
  const game = series.games[gi];
  const setWinner = (t: TeamKey) =>
    update((s) => ({ ...s, series: { ...s.series, games: s.series.games.map((g, i) => (i === gi ? { ...g, winner: t } : g)) } }));
  const next = (blue: TeamKey) =>
    update((s) => ({ ...s, series: { ...s.series, games: [...s.series.games, newGame(blue)], current: s.series.games.length } }));
  const loser = game.winner ? other(game.winner) : null;
  return (
    <div className="result" data-testid="result-panel">
      {!game.winner ? (
        <>
          <h2>Draft complete. Who won Game {gi + 1}?</h2>
          <div className="row">
            {(['A', 'B'] as TeamKey[]).map((t) => (
              <button key={t} className={`btn big ${sideOfTeam(game, t)}`} onClick={() => setWinner(t)} data-testid={`win-${t}`}>
                {teams[t].name} won
              </button>
            ))}
          </div>
        </>
      ) : winner ? (
        <>
          <h2>{teams[winner].name} win the series {score(series)[winner]}–{score(series)[other(winner)]}</h2>
          <p className="muted">The full draft history, bans, picks and Fearless usage are on the summary page.</p>
          <div className="row"><button className="btn big primary" onClick={goSummary} data-testid="go-summary">Open series summary →</button></div>
        </>
      ) : (
        <>
          <h2>{teams[game.winner].tag} take Game {gi + 1}. Set up Game {gi + 2}</h2>
          <p className="muted">{series.fearless ? `Fearless: all ${game.actions.length ? 10 : 0} champions picked this game will be locked for both teams. ` : ''}Losing team chooses side.</p>
          <div className="row">
            <button className="btn big blue" onClick={() => next(loser!)} data-testid="next-loser-blue">Game {gi + 2}: {teams[loser!].tag} on blue</button>
            <button className="btn big red" onClick={() => next(game.winner!)} data-testid="next-loser-red">Game {gi + 2}: {teams[loser!].tag} on red</button>
          </div>
        </>
      )}
    </div>
  );
}
