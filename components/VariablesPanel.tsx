'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { RuntimeValue } from '@/lib/codeExecutor';

interface VariableEntry {
  name: string;
  value: RuntimeValue;
  type: string;
  kind: 'variable' | 'constant';
}

interface VariablesPanelProps {
  memory: Record<string, RuntimeValue>;
  declarations?: { name: string; kind: 'variable' | 'constant'; type?: string; initialValue?: RuntimeValue }[];
  constants?: Record<string, RuntimeValue>;
  className?: string;
}

type FilterMode = 'all' | 'variables' | 'constants';
type SortMode = 'az' | 'za' | 'type';

function formatValue(value: RuntimeValue): string {
  if (value === undefined) return '—';
  if (typeof value === 'string') return `"${value}"`;
  if (Array.isArray(value)) return '[' + value.map(v => typeof v === 'number' ? v : `"${v}"`).join(', ') + ']';
  if (typeof value === 'number') return value % 1 !== 0 ? value.toFixed(2) : String(value);
  return String(value);
}

function getAccent(value: RuntimeValue, isConstant: boolean) {
  if (isConstant) {
    return { border: 'border-cyan-400/40', bg: 'bg-cyan-500/5', text: 'text-cyan-200', glow: 'rgba(0,245,255,0.4)', badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' };
  }
  if (value === undefined) {
    return { border: 'border-zinc-500/30', bg: 'bg-zinc-500/5 border-dashed', text: 'text-zinc-400', glow: 'rgba(120,120,140,0.2)', badge: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30' };
  }
  if (typeof value === 'string') {
    return { border: 'border-amber-400/40', bg: 'bg-amber-500/5', text: 'text-amber-300', glow: 'rgba(255,214,10,0.4)', badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40' };
  }
  if (Array.isArray(value)) {
    return { border: 'border-purple-400/40', bg: 'bg-purple-500/5', text: 'text-purple-300', glow: 'rgba(177,74,237,0.4)', badge: 'bg-purple-500/20 text-purple-200 border-purple-400/40' };
  }
  return { border: 'border-green-400/40', bg: 'bg-green-500/5', text: 'text-green-300', glow: 'rgba(57,255,20,0.4)', badge: 'bg-green-500/20 text-green-200 border-green-400/40' };
}

function getBadgeLabel(value: RuntimeValue, isConstant: boolean): string {
  if (isConstant) return 'CONST';
  if (value === undefined) return 'VIDE';
  if (typeof value === 'string') return 'STR';
  if (Array.isArray(value)) return 'ARR';
  return 'NUM';
}

export function VariablesPanel({
  memory, declarations, constants, className = '',
}: VariablesPanelProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sort, setSort] = useState<SortMode>('az');

  const decls = useMemo(() => {
    const all = Object.entries(memory).map(([name, value]) => ({
      name,
      value,
      kind: (constants && name in constants ? 'constant' : 'variable') as 'variable' | 'constant',
    }));

    if (declarations && declarations.length > 0) {
      const seen = new Set(declarations.map(d => d.name));
      for (const d of declarations) {
        if (!seen.has(d.name)) {
          all.push({ name: d.name, value: d.initialValue, kind: d.kind });
          seen.add(d.name);
        }
      }
    }

    return all;
  }, [memory, declarations, constants]);

  const filtered = useMemo(() => {
    let items = decls;

    if (filter === 'variables') {
      items = items.filter(e => e.kind === 'variable');
    } else if (filter === 'constants') {
      items = items.filter(e => e.kind === 'constant');
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(e => e.name.toLowerCase().includes(q));
    }

    items = [...items].sort((a, b) => {
      if (sort === 'az') {
        const ac = a.kind === 'constant' ? 0 : 1;
        const bc = b.kind === 'constant' ? 0 : 1;
        if (ac !== bc) return ac - bc;
        return a.name.localeCompare(b.name);
      }
      if (sort === 'za') {
        const ac = a.kind === 'constant' ? 0 : 1;
        const bc = b.kind === 'constant' ? 0 : 1;
        if (ac !== bc) return ac - bc;
        return b.name.localeCompare(a.name);
      }
      if (sort === 'type') {
        const byKind = a.kind === 'constant' ? -1 : 1;
        const bk = b.kind === 'constant' ? -1 : 1;
        if (byKind !== bk) return byKind - bk;
        const ta = typeof a.value;
        const tb = typeof b.value;
        if (ta !== tb) return ta.localeCompare(tb);
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

    return items;
  }, [decls, filter, search, sort]);

  const filterBtns: { key: FilterMode; label: string }[] = [
    { key: 'all', label: 'Toutes' },
    { key: 'variables', label: 'Variables' },
    { key: 'constants', label: 'Constantes' },
  ];

  const sortBtns: { key: SortMode; label: string }[] = [
    { key: 'az', label: 'A-Z' },
    { key: 'za', label: 'Z-A' },
    { key: 'type', label: 'Type' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`neon-card rounded-2xl p-5 flex flex-col ${className}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-display font-bold text-cyan-300 uppercase tracking-widest">
            Variables
          </h3>
        </div>
        <span className="text-[10px] font-mono text-cyan-100/40 uppercase tracking-widest">
          {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-3 mb-4">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher une variable..."
          className="w-full bg-black/40 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-sm text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors"
        />

        <div className="flex gap-2 flex-wrap">
          {filterBtns.map(btn => (
            <button
              key={btn.key}
              onClick={() => setFilter(btn.key)}
              className={`text-[10px] font-display font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg border transition-colors ${
                filter === btn.key
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                  : 'bg-black/20 text-cyan-100/40 border-cyan-500/10 hover:border-cyan-400/30 hover:text-cyan-100/60'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <div className="flex-1" />
          {sortBtns.map(btn => (
            <button
              key={btn.key}
              onClick={() => setSort(btn.key)}
              className={`text-[10px] font-display font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg border transition-colors ${
                sort === btn.key
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                  : 'bg-black/20 text-cyan-100/40 border-cyan-500/10 hover:border-cyan-400/30 hover:text-cyan-100/60'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-cyan-100/30 text-sm italic font-mono"
        >
          Aucune variable trouvée
        </motion.p>
      ) : (
        <div className="flex flex-col gap-2 flex-1 overflow-y-auto scrollbar-thin pr-1">
          <AnimatePresence mode="popLayout" initial={true}>
            {filtered.map(entry => {
              const isConst = entry.kind === 'constant';
              const accent = getAccent(entry.value, isConst);
              const badge = getBadgeLabel(entry.value, isConst);
              return (
                <motion.div
                  key={entry.name}
                  layout
                  initial={{ opacity: 0, rotateX: -90, y: 20, scale: 0.7 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                  exit={{ opacity: 0, rotateX: 90, scale: 0.5, transition: { duration: 0.3 } }}
                  transition={{ type: 'spring', stiffness: 200, damping: 18, mass: 0.7 }}
                  whileHover={{ y: -2, scale: 1.02, boxShadow: `0 0 20px ${accent.glow}` }}
                  style={{ transformPerspective: 1000, transformOrigin: 'center' }}
                  className={`relative p-3 rounded-xl border ${accent.border} ${accent.bg} backdrop-blur-sm overflow-hidden`}
                >
                  <div className="flex items-center justify-between mb-1.5 relative z-10">
                    <motion.span layout="position" className={`font-mono font-bold text-sm ${accent.text}`}>
                      {entry.name}
                    </motion.span>
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
                      className={`text-[9px] font-display font-bold uppercase tracking-widest px-1.5 py-0.5 rounded border ${accent.badge}`}
                    >
                      {badge}
                    </motion.span>
                  </div>
                  <div className={`text-base font-bold font-mono min-h-[1.5em] ${entry.value === undefined ? 'text-zinc-500' : 'text-foreground'}`}>
                    {formatValue(entry.value)}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
