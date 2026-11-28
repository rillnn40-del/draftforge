import { createContext, useContext, useMemo, useState } from 'react';
import type { Champion } from '../types';

export const ChampCtx = createContext<Map<string, Champion>>(new Map());
export const useChamps = () => useContext(ChampCtx);

export function ChampIcon({
  id, size = 48, className = '', title, badge,
}: { id: string; size?: number; className?: string; title?: string; badge?: string }) {
  const champs = useChamps();
  const c = champs.get(id);
  const [failed, setFailed] = useState(false);
  const name = c?.name ?? id;
  return (
    <span className={`champ-icon ${className}`} style={{ width: size, height: size }} title={title ?? name}>
      {c && !failed ? (
        <img src={c.img} alt={name} width={size} height={size} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="champ-fallback" style={{ fontSize: size * 0.32 }}>{name.slice(0, 2)}</span>
      )}
      {badge && <span className="champ-badge">{badge}</span>}
    </span>
  );
}

/** Autocomplete input that adds a champion id. Enter adds the first match. */
export function ChampPicker({
  onAdd, exclude = [], placeholder = 'Add champion…', testId,
}: { onAdd: (id: string) => void; exclude?: string[]; placeholder?: string; testId?: string }) {
  const champs = useChamps();
  const [q, setQ] = useState('');
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/[^a-z]/g, '');
    if (!s) return [];
    return [...champs.values()]
      .filter((c) => !exclude.includes(c.id))
      .filter((c) => c.name.toLowerCase().replace(/[^a-z]/g, '').includes(s) || c.id.toLowerCase().includes(s))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(s)) - Number(!b.name.toLowerCase().startsWith(s)))
      .slice(0, 6);
  }, [q, champs, exclude]);
  const add = (id: string) => {
    onAdd(id);
    setQ('');
  };
  return (
    <div className="picker">
      <input
        value={q}
        data-testid={testId}
        placeholder={placeholder}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches[0]) add(matches[0].id);
          if (e.key === 'Escape') setQ('');
        }}
      />
      {matches.length > 0 && (
        <div className="picker-menu">
          {matches.map((c) => (
            <button key={c.id} onMouseDown={(e) => e.preventDefault()} onClick={() => add(c.id)}>
              <ChampIcon id={c.id} size={22} /> {c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#60a5fa" />
        </linearGradient>
      </defs>
      <path d="M32 4 56 18v28L32 60 8 46V18z" fill="#0b1220" stroke="url(#lg)" strokeWidth="4" />
      <path d="M20 38h24l-4-8H24zM27 30v-8h10v8" fill="url(#lg)" />
    </svg>
  );
}

export function LockIcon({ size = 13 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden style={{ verticalAlign: '-2px' }}>
      <rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}
