import { useRef, useState } from 'react';
import type { AppState, Role, TeamKey, TeamProfile } from '../types';
import { ROLES, ROLE_LABEL } from '../types';
import { blankTeam, download, sampleTeams, validate } from '../storage';
import { ChampIcon, ChampPicker, useChamps } from './common';

type Update = (fn: (s: AppState) => AppState) => void;

export function TeamsView({ state, update }: { state: AppState; update: Update }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3500);
  };
  const setTeam = (k: TeamKey, fn: (t: TeamProfile) => TeamProfile) =>
    update((s) => ({ ...s, teams: { ...s.teams, [k]: fn(s.teams[k]) } }));

  const onImport = async (f: File) => {
    const fail = () => flash('Import failed: not a DraftForge JSON file');
    try {
      const parsed = validate(JSON.parse(await f.text()));
      if (!parsed) {
        fail();
        return;
      }
      update(() => parsed);
      flash(`Imported ${f.name}`);
    } catch {
      fail();
    }
  };

  return (
    <div className="teams-page">
      <div className="toolbar">
        <div>
          <h1>Teams &amp; Scouting</h1>
          <p className="muted">Champion pools by role, comfort picks (★), and scouting notes. Saved in this browser automatically.</p>
        </div>
        <div className="row">
          {msg && <span className="flash">{msg}</span>}
          <button className="btn" onClick={() => { update((s) => ({ ...s, teams: sampleTeams() })); flash('Sample teams loaded'); }} data-testid="load-sample">Load sample teams</button>
          <button className="btn" onClick={() => download('draftforge-teams.json', JSON.stringify({ version: 1, teams: state.teams }, null, 2))}>Export JSON</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Import JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          <button className="btn ghost" onClick={() => { if (confirm('Clear both teams?')) update((s) => ({ ...s, teams: { A: blankTeam('Our Team', 'OUR'), B: blankTeam('Opponent', 'OPP') } })); }}>Clear</button>
        </div>
      </div>
      <div className="team-cards">
        {(['A', 'B'] as TeamKey[]).map((k) => (
          <TeamCard key={k} k={k} team={state.teams[k]} setTeam={(fn) => setTeam(k, fn)} />
        ))}
      </div>
    </div>
  );
}

function ChipList({ ids, onRemove, comfort, onToggleComfort }: { ids: string[]; onRemove: (id: string) => void; comfort?: string[]; onToggleComfort?: (id: string) => void }) {
  const champs = useChamps();
  return (
    <div className="chips">
      {ids.map((id) => (
        <span key={id} className={`chip ${comfort?.includes(id) ? 'comfort' : ''}`}>
          <ChampIcon id={id} size={22} />
          <span>{champs.get(id)?.name ?? id}</span>
          {onToggleComfort && (
            <button className="star" title="Toggle comfort pick" onClick={() => onToggleComfort(id)}>{comfort?.includes(id) ? '★' : '☆'}</button>
          )}
          <button className="x" title="Remove" onClick={() => onRemove(id)}>×</button>
        </span>
      ))}
    </div>
  );
}

function TeamCard({ k, team, setTeam }: { k: TeamKey; team: TeamProfile; setTeam: (fn: (t: TeamProfile) => TeamProfile) => void }) {
  const addPool = (r: Role, id: string) => setTeam((t) => ({ ...t, pools: { ...t.pools, [r]: t.pools[r].includes(id) ? t.pools[r] : [...t.pools[r], id] } }));
  const removePool = (r: Role, id: string) =>
    setTeam((t) => ({ ...t, pools: { ...t.pools, [r]: t.pools[r].filter((x) => x !== id) }, comfort: t.comfort.filter((x) => x !== id || ROLES.some((rr) => rr !== r && t.pools[rr].includes(id))) }));
  const toggleComfort = (id: string) => setTeam((t) => ({ ...t, comfort: t.comfort.includes(id) ? t.comfort.filter((x) => x !== id) : [...t.comfort, id] }));
  const setScout = (key: 'priority' | 'firstPicks', fn: (a: string[]) => string[]) =>
    setTeam((t) => ({ ...t, scouting: { ...t.scouting, [key]: fn(t.scouting[key]) } }));

  return (
    <section className={`team-card team-${k}`} data-testid={`team-${k}`}>
      <div className="team-card-head">
        <input className="name-input" value={team.name} onChange={(e) => setTeam((t) => ({ ...t, name: e.target.value }))} aria-label="Team name" data-testid={`name-${k}`} />
        <input className="tag-input" value={team.tag} maxLength={4} onChange={(e) => setTeam((t) => ({ ...t, tag: e.target.value.toUpperCase() }))} aria-label="Team tag" />
      </div>
      <div className="sub">Champion pools</div>
      {ROLES.map((r) => (
        <div key={r} className="pool-row">
          <span className="role-tag wide">{ROLE_LABEL[r]}</span>
          <ChipList ids={team.pools[r]} onRemove={(id) => removePool(r, id)} comfort={team.comfort} onToggleComfort={toggleComfort} />
          <ChampPicker onAdd={(id) => addPool(r, id)} exclude={team.pools[r]} placeholder="+ add" testId={`pool-${k}-${r}`} />
        </div>
      ))}
      <div className="sub">Scouting</div>
      <div className="pool-row">
        <span className="role-tag wide scout">Priority</span>
        <ChipList ids={team.scouting.priority} onRemove={(id) => setScout('priority', (a) => a.filter((x) => x !== id))} />
        <ChampPicker onAdd={(id) => setScout('priority', (a) => (a.includes(id) ? a : [...a, id]))} exclude={team.scouting.priority} placeholder="+ add" testId={`prio-${k}`} />
      </div>
      <div className="pool-row">
        <span className="role-tag wide scout">First pick</span>
        <ChipList ids={team.scouting.firstPicks} onRemove={(id) => setScout('firstPicks', (a) => a.filter((x) => x !== id))} />
        <ChampPicker onAdd={(id) => setScout('firstPicks', (a) => (a.includes(id) ? a : [...a, id]))} exclude={team.scouting.firstPicks} placeholder="+ add" testId={`fp-${k}`} />
      </div>
      <textarea className="notes" placeholder="Scouting notes: tendencies, jungle paths, objective habits…" value={team.scouting.notes}
        onChange={(e) => setTeam((t) => ({ ...t, scouting: { ...t.scouting, notes: e.target.value } }))} data-testid={`notes-${k}`} />
    </section>
  );
}
