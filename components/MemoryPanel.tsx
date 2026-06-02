'use client';

import { useRef, useEffect, useState, useCallback, useMemo, type ReactNode, forwardRef } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import type { RuntimeValue, CallFrame } from '@/lib/codeExecutor';
import { scale } from '@/lib/animations';
import { tokenizeExpression, type ParsedExpression, getValueColor } from '@/lib/memoryAnimation';
import { playSound } from '@/lib/sound';
import { useTheme } from '@/lib/themeProvider';

export interface LastAssignment {
  target: string;
  sources: string[];
  value: RuntimeValue;
  expression: string;
  fromRect?: DOMRect;
  isFirstAssign?: boolean;
}

export interface VariableDeclaration {
  name: string;
  kind: 'variable' | 'constant';
  type?: string;
  initialValue?: RuntimeValue;
}

interface MemoryPanelProps {
  memory: Record<string, RuntimeValue>;
  constants?: Record<string, RuntimeValue>;
  lastAssignment?: LastAssignment | null;
  declarations?: VariableDeclaration[];
  className?: string;
  callStack?: CallFrame[];
  functions?: { name: string; params: { name: string; type: string }[]; bodyStart: number; bodyEnd: number }[];
  currentLine?: number;
}

const BUILT_IN_CONSTANTS = new Set(['PI', 'e']);
const VALUE_CHANGE_MS = 500;
const FLASH_MS = 600;
const PULSE_MS = 700;
const FLY_MS = 700;

function formatValue(value: RuntimeValue): string {
  if (value === undefined) return '—';
  if (typeof value === 'string') return `"${value}"`;
  if (Array.isArray(value)) return '[' + value.map(v => typeof v === 'number' ? v : `"${v}"`).join(', ') + ']';
  if (typeof value === 'number') return value % 1 !== 0 ? value.toFixed(2) : String(value);
  return String(value);
}

function valueKey(v: RuntimeValue): string {
  if (v === undefined) return 'u:undef';
  if (typeof v === 'string') return `s:${v}`;
  if (typeof v === 'number') return `n:${v}`;
  if (Array.isArray(v)) return `a:${v.join(',')}`;
  return String(v);
}

interface ExprAnim {
  id: number;
  target: string;
  expression: ParsedExpression;
  sourceValues: { name: string; value: RuntimeValue }[];
  resultValue: RuntimeValue;
  phase: 'show' | 'flying' | 'merging' | 'done';
}

interface FlyChip {
  id: number;
  value: RuntimeValue;
  color: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  duration: number;
  onArrive?: () => void;
}

interface FlashEntry { name: string; ts: number; }
interface PulseEntry { name: string; ts: number; }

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

function getBadgeLabel(value: RuntimeValue, isConstant: boolean, isColorblind?: boolean): string {
  const shapes: Record<string, string> = { CONST: '◆', NUM: '●', STR: '■', ARR: '▲', VIDE: '—' };
  if (isConstant) return isColorblind ? '◆ CONST' : 'CONST';
  if (value === undefined) return isColorblind ? '— VIDE' : 'VIDE';
  if (typeof value === 'string') return isColorblind ? '■ STR' : 'STR';
  if (Array.isArray(value)) return isColorblind ? '▲ ARR' : 'ARR';
  return isColorblind ? '● NUM' : 'NUM';
}

function TypeIcon({ type, isConstant }: { type: string; isConstant: boolean }) {
  const svgProps = { width: 14, height: 14, viewBox: '0 0 14 14', className: 'inline-block mr-0.5 align-text-bottom' };
  switch (type) {
    case 'NUM':
      return (
        <svg {...svgProps}>
          <rect x="1" y="1" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.3" />
          <text x="2" y="10.5" fontSize="9" fontWeight="bold" fill="#39ff14" fontFamily="monospace">42</text>
        </svg>
      );
    case 'STR':
      return (
        <svg {...svgProps}>
          <text x="1" y="10" fontSize="9" fontWeight="bold" fill="#f59e0b" fontFamily="serif" fontStyle="italic">Ab</text>
          <text x="9" y="12" fontSize="8" fill="#f59e0b" opacity="0.5" fontFamily="serif">"</text>
        </svg>
      );
    case 'ARR':
      return (
        <svg {...svgProps}>
          <text x="0.5" y="10.5" fontSize="9" fontWeight="bold" fill="#a855f7" fontFamily="monospace">[</text>
          <circle cx="6" cy="7" r="1" fill="#a855f7" opacity="0.4" />
          <circle cx="9" cy="7" r="1" fill="#a855f7" opacity="0.4" />
          <text x="10.5" y="10.5" fontSize="9" fontWeight="bold" fill="#a855f7" fontFamily="monospace">]</text>
        </svg>
      );
    case 'CONST':
      return (
        <svg {...svgProps}>
          <rect x="3" y="5.5" width="8" height="5" rx="1" fill="none" stroke="#00f5ff" strokeWidth="1.2" />
          <rect x="4.5" y="3" width="5" height="3.5" rx="0.8" fill="none" stroke="#00f5ff" strokeWidth="1.2" />
          <line x1="7" y1="8.5" x2="7" y2="9.5" stroke="#00f5ff" strokeWidth="0.8" />
        </svg>
      );
    case 'VIDE':
      return (
        <svg {...svgProps}>
          <line x1="3" y1="7" x2="11" y2="7" stroke="#a1a1aa" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export function MemoryPanel({
  memory, constants = {}, lastAssignment, declarations = [], className = '',
  callStack, functions, currentLine,
}: MemoryPanelProps) {
  const isConstant = (name: string) => BUILT_IN_CONSTANTS.has(name) || constants[name] !== undefined;
  const cellRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const inputRef = useRef<HTMLElement | null>(null);
  const [exprAnim, setExprAnim] = useState<ExprAnim | null>(null);
  const [recentChanges, setRecentChanges] = useState<{ id: number; name: string; oldValue: RuntimeValue }[]>([]);
  const [pulses, setPulses] = useState<PulseEntry[]>([]);
  const [flashes, setFlashes] = useState<FlashEntry[]>([]);
  const [flyChips, setFlyChips] = useState<FlyChip[]>([]);
  const recentChangeIdRef = useRef(0);
  const exprIdRef = useRef(0);
  const flyChipIdRef = useRef(0);
  const prevMemoryRef = useRef<Record<string, RuntimeValue>>({});
  const lastAssignmentRef = useRef<typeof lastAssignment>(lastAssignment);

  const activeFunction = useMemo(() => {
    if (!callStack || callStack.length === 0 || !functions || functions.length === 0 || currentLine === undefined) return null;
    for (const fn of functions) {
      if (currentLine >= fn.bodyStart && currentLine < fn.bodyEnd) {
        return fn;
      }
    }
    return null;
  }, [callStack, functions, currentLine]);

  const localVarNames = useMemo(() => {
    if (!activeFunction) return new Set<string>();
    return new Set(activeFunction.params.map(p => p.name));
  }, [activeFunction]);

  useEffect(() => {
    inputRef.current = document.querySelector('[data-tour="terminal-input"]');
  });

  const triggerPulse = useCallback((name: string) => {
    const ts = Date.now();
    setPulses(prev => [...prev.filter(p => p.name !== name), { name, ts }]);
    setTimeout(() => {
      setPulses(prev => prev.filter(p => !(p.name === name && Date.now() - p.ts >= scale(PULSE_MS))));
    }, scale(PULSE_MS) + 100);
  }, []);

  const triggerFlash = useCallback((name: string) => {
    const ts = Date.now();
    setFlashes(prev => [...prev.filter(f => f.name !== name), { name, ts }]);
    setTimeout(() => {
      setFlashes(prev => prev.filter(f => !(f.name === name && Date.now() - f.ts >= scale(FLASH_MS))));
    }, scale(FLASH_MS) + 100);
  }, []);

  const triggerErase = useCallback((name: string, oldValue: RuntimeValue) => {
    recentChangeIdRef.current += 1;
    const id = recentChangeIdRef.current;
    setRecentChanges(prev => [...prev.filter(c => c.name !== name), { id, name, oldValue }]);
    setTimeout(() => {
      setRecentChanges(prev => prev.filter(c => c.id !== id));
    }, scale(VALUE_CHANGE_MS) + scale(350) + 200);
  }, []);

  useEffect(() => {
    const prev = prevMemoryRef.current;
    for (const [name, value] of Object.entries(memory)) {
      if (value === undefined) continue;
      if (name in prev && prev[name] !== undefined && prev[name] !== value) {
        triggerErase(name, prev[name]);
        triggerFlash(name);
      }
    }
    prevMemoryRef.current = { ...memory };
  }, [memory, triggerErase, triggerFlash]);

  const launchFlyChip = useCallback((fromEl: HTMLElement | null, toEl: HTMLElement | null, value: RuntimeValue, onArrive?: () => void) => {
    if (!fromEl || !toEl) return;
    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();
    const id = ++flyChipIdRef.current;
    setFlyChips(prev => [...prev, {
      id, value, color: getValueColor(value),
      fromX: fromRect.left + fromRect.width / 2,
      fromY: fromRect.top + fromRect.height / 2,
      toX: toRect.left + toRect.width / 2,
      toY: toRect.top + toRect.height / 2,
      duration: scale(FLY_MS),
      onArrive,
    }]);
  }, []);

  useEffect(() => {
    (window as unknown as { __memoryFlyIn: (toName: string, value: RuntimeValue) => void }).__memoryFlyIn = (toName, value) => {
      const toEl = cellRefs.current[toName];
      launchFlyChip(inputRef.current, toEl, value, () => { playSound('input_fly'); triggerFlash(toName); });
    };
  }, [launchFlyChip, triggerFlash]);

  useEffect(() => {
    if (!lastAssignment) { setExprAnim(null); return; }
    if (lastAssignment === lastAssignmentRef.current) return;
    lastAssignmentRef.current = lastAssignment;

    if (lastAssignment.isFirstAssign && lastAssignment.fromRect) {
      const fromEl = { getBoundingClientRect: () => lastAssignment.fromRect! } as HTMLElement;
      const toEl = cellRefs.current[lastAssignment.target];
      launchFlyChip(fromEl, toEl, lastAssignment.value, () => {
        playSound('input_fly');
        triggerFlash(lastAssignment.target);
      });
      return;
    }

    const parsed = tokenizeExpression(lastAssignment.expression, memory);
    if (!parsed.hasSources || parsed.isLiteralOnly) {
      triggerFlash(lastAssignment.target);
      playSound('assign');
      return;
    }

    const id = exprIdRef.current++;
    const sourceValues = parsed.sourceNames
      .map(name => ({ name, value: memory[name] }))
      .filter(s => s.value !== undefined);
    if (sourceValues.length === 0) { triggerFlash(lastAssignment.target); return; }

    sourceValues.forEach(s => triggerPulse(s.name));

    setExprAnim({
      id,
      target: lastAssignment.target,
      expression: parsed,
      sourceValues,
      resultValue: lastAssignment.value,
      phase: 'show',
    });

    const showMs = scale(280);
    const flyingTimer = setTimeout(() => {
      setExprAnim(prev => prev && prev.id === id ? { ...prev, phase: 'flying' } : prev);
    }, showMs);
    const mergeTimer = setTimeout(() => {
      setExprAnim(prev => prev && prev.id === id ? { ...prev, phase: 'merging' } : prev);
    }, showMs + scale(600));
    const doneTimer = setTimeout(() => {
      setExprAnim(prev => prev && prev.id === id ? null : prev);
      triggerFlash(lastAssignment.target);
      playSound('operation');
    }, showMs + scale(600) + scale(700));

    return () => {
      clearTimeout(flyingTimer); clearTimeout(mergeTimer); clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAssignment]);

  const globalDecls = useMemo(() => {
    const raw = declarations.length > 0
      ? declarations
      : Object.keys(memory).length > 0
        ? Object.keys(memory).map(name => ({ name, kind: (isConstant(name) ? 'constant' : 'variable') as 'variable' | 'constant' }))
        : [];
    return raw.filter(d => !localVarNames.has(d.name));
  }, [declarations, memory, isConstant, localVarNames]);

  const localDecls = useMemo(() => {
    if (!activeFunction) return [];
    return activeFunction.params.map(p => ({
      name: p.name,
      kind: 'variable' as const,
      type: p.type,
    }));
  }, [activeFunction]);

  const sortedGlobalDecls = useMemo(() => {
    return [...globalDecls].sort((a, b) => {
      const aIsConst = a.kind === 'constant' || isConstant(a.name);
      const bIsConst = b.kind === 'constant' || isConstant(b.name);
      if (aIsConst !== bIsConst) return aIsConst ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [globalDecls, isConstant]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className={`neon-card rounded-2xl p-5 flex flex-col ${className}`}
        data-tour="memory-panel"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-lg"
            >
              💾
            </motion.span>
            <h3 className="text-xs font-display font-bold text-cyan-300 uppercase tracking-widest">
              Mémoire Vive
            </h3>
          </div>
          <span className="text-[10px] font-mono text-cyan-100/40 uppercase tracking-widest">
            {sortedGlobalDecls.length + localDecls.length} slot{(sortedGlobalDecls.length + localDecls.length) > 1 ? 's' : ''}
          </span>
        </div>
        {!activeFunction && sortedGlobalDecls.length === 0 ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-cyan-100/30 text-sm italic font-mono"
          >
            ⏳ Aucune variable déclarée
          </motion.p>
        ) : (
          <LayoutGroup>
            {activeFunction && localDecls.length > 0 && (
              <div className="mb-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[10px] font-display font-bold text-amber-300 uppercase tracking-widest border border-amber-400/30 px-1.5 py-0.5 rounded bg-amber-500/10">
                    🔧 {activeFunction.name}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-100/40">— scope local</span>
                </div>
                <motion.div layout className="grid grid-cols-2 gap-3 flex-1 overflow-y-auto scrollbar-thin pr-1">
                  <AnimatePresence mode="popLayout" initial={true}>
                    {localDecls.map(decl => {
                      const value = memory[decl.name];
                      const constantKind = decl.kind === 'constant' || isConstant(decl.name);
                      const exprTarget = exprAnim?.target === decl.name ? exprAnim : null;
                      const recentChange = recentChanges.find(c => c.name === decl.name);
                      const emitPulse = pulses.some(p => p.name === decl.name);
                      const isFlash = flashes.some(f => f.name === decl.name);
                      return (
                        <MemoryCard
                          key={decl.name}
                          refCallback={el => { cellRefs.current[decl.name] = el; }}
                          name={decl.name}
                          value={value}
                          isConstant={constantKind}
                          exprAnim={exprTarget}
                          recentOldValue={recentChange?.oldValue}
                          emitPulse={emitPulse}
                          flash={isFlash}
                          isLocal={true}
                        />
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
            {sortedGlobalDecls.length > 0 && (
              <div>
                {activeFunction && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest">🌐 Global</span>
                    <span className="text-[10px] font-mono text-cyan-100/40">— {sortedGlobalDecls.length} variable{sortedGlobalDecls.length > 1 ? 's' : ''}</span>
                  </div>
                )}
                <motion.div layout className="grid grid-cols-2 gap-3 flex-1 overflow-y-auto scrollbar-thin pr-1">
                  <AnimatePresence mode="popLayout" initial={true}>
                    {sortedGlobalDecls.map(decl => {
                      const value = memory[decl.name];
                      const constantKind = decl.kind === 'constant' || isConstant(decl.name);
                      const exprTarget = exprAnim?.target === decl.name ? exprAnim : null;
                      const recentChange = recentChanges.find(c => c.name === decl.name);
                      const emitPulse = pulses.some(p => p.name === decl.name);
                      const isFlash = flashes.some(f => f.name === decl.name);
                      const isShadowed = activeFunction && localVarNames.has(decl.name);
                      return (
                        <MemoryCard
                          key={decl.name}
                          refCallback={el => { cellRefs.current[decl.name] = el; }}
                          name={decl.name}
                          value={value}
                          isConstant={constantKind}
                          exprAnim={exprTarget}
                          recentOldValue={recentChange?.oldValue}
                          emitPulse={emitPulse}
                          flash={isFlash}
                          isShadowed={isShadowed}
                        />
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
          </LayoutGroup>
        )}
      </motion.div>
      <FlyChipLayer chips={flyChips} onClear={id => setFlyChips(p => p.filter(c => c.id !== id))} />
    </>
  );
}

interface MemoryCardProps {
  name: string;
  value: RuntimeValue;
  isConstant: boolean;
  exprAnim?: ExprAnim | null;
  recentOldValue?: RuntimeValue;
  emitPulse?: boolean;
  flash?: boolean;
  isLocal?: boolean;
  isShadowed?: boolean;
  refCallback: (el: HTMLDivElement | null) => void;
}

const MemoryCard = forwardRef<HTMLDivElement, MemoryCardProps>(function MemoryCard(
  { name, value, isConstant, exprAnim, recentOldValue, emitPulse, flash, isLocal, isShadowed, refCallback },
  ref
) {
  const { theme } = useTheme();
  const accent = getAccent(value, isConstant);
  const badge = getBadgeLabel(value, isConstant, theme === 'colorblind');
  const showExprAnim = !!exprAnim;
  const eraseDuration = scale(350);
  const valueAppearDelay = recentOldValue !== undefined ? eraseDuration / 1000 + 0.05 : 0;
  return (
    <motion.div
      ref={(el: HTMLDivElement | null) => { refCallback(el); if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      layout
      initial={{ opacity: 0, rotateX: -90, y: 20, scale: 0.7 }}
      animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
      exit={{ opacity: 0, rotateX: 90, scale: 0.5, transition: { duration: 0.3 } }}
      transition={{ type: 'spring', stiffness: 200, damping: 18, mass: 0.7 }}
      whileHover={{ y: -2, scale: 1.02, boxShadow: `0 0 20px ${accent.glow}` }}
      style={{ transformPerspective: 1000, transformOrigin: 'center' }}
      className={`relative p-3 rounded-xl border ${accent.border} ${accent.bg} backdrop-blur-sm overflow-hidden ${flash ? 'shadow-[0_0_28px_rgba(255,255,255,0.4)]' : ''} ${isLocal ? 'border-l-2 border-l-amber-400' : ''} ${isShadowed ? 'opacity-40' : ''}`}
    >
      {emitPulse && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.5, 0], scale: [0.8, 1.3, 1.5] }}
          transition={{ duration: scale(PULSE_MS) / 1000, ease: 'easeOut' }}
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ background: `radial-gradient(circle, ${accent.glow} 0%, transparent 70%)` }}
        />
      )}
      <div className="flex items-center justify-between mb-1.5 relative z-10">
        <motion.span layout="position" className={`font-mono font-bold text-sm ${accent.text}`}>
          {isConstant && <span className="text-cyan-400/60 mr-1">⚙</span>}
          {name}
        </motion.span>
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
          className={`text-[9px] font-display font-bold uppercase tracking-widest px-1.5 py-0.5 rounded border flex items-center ${accent.badge}`}
        >
          <TypeIcon type={badge} isConstant={isConstant} />
          {badge}
        </motion.span>
      </div>
      <div className="text-base font-bold text-foreground font-mono min-h-[1.5em] relative">
        {recentOldValue !== undefined && !showExprAnim && (
          <>
            <EraseLineSvg active />
            <motion.span
              key={`old-${valueKey(recentOldValue)}`}
              initial={{ opacity: 0.6, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -18, scale: 0.85 }}
              transition={{ duration: eraseDuration / 1000, ease: 'easeOut' }}
              className="absolute inset-0 flex items-center font-bold font-mono line-through"
              style={{ color: '#ff2d78' }}
            >
              {formatValue(recentOldValue)}
            </motion.span>
          </>
        )}
        {showExprAnim && exprAnim ? (
          <ExpressionDisplay exprAnim={exprAnim} />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={recentOldValue !== undefined ? 'stale' : valueKey(value)}
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.9 }}
              transition={{ duration: scale(VALUE_CHANGE_MS) / 1000, ease: 'easeOut', delay: valueAppearDelay }}
              className="block"
            >
              {formatValue(value)}
            </motion.span>
          </AnimatePresence>
        )}
      </div>
    </motion.div>
  );
});

function EraseLineSvg({ active }: { active: boolean }) {
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ width: '100%', height: '100%' }}
    >
      <motion.line
        x1="0"
        y1="50"
        x2="100"
        y2="50"
        stroke="#ff2d78"
        strokeWidth="3"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={active ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={{ duration: scale(350) / 1000, ease: 'easeOut' }}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function ExpressionDisplay({ exprAnim }: { exprAnim: ExprAnim }) {
  const { expression, sourceValues, phase, resultValue } = exprAnim;

  if (phase === 'show' || phase === 'flying') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.5 }}
        transition={{ duration: scale(280) / 1000 }}
        className="absolute inset-0 flex items-center justify-center gap-1 flex-wrap font-mono font-bold"
      >
        {expression.tokens.map((tok, idx) => {
          if (tok.kind === 'operator') {
            const opChar = tok.value === '*' ? '×' : tok.value === '/' ? '÷' : tok.value === 'mod' ? ' mod ' : tok.value;
            return <span key={idx} className="text-cyan-300 px-0.5">{opChar}</span>;
          }
          if (tok.kind === 'paren') {
            return <span key={idx} className="text-cyan-100/60">{tok.value}</span>;
          }
          if (tok.kind === 'number' || tok.kind === 'string') {
            return <span key={idx} className="text-amber-200">{tok.value}</span>;
          }
          if (tok.kind === 'variable' && tok.sourceName) {
            const color = getValueColor(tok.sourceValue);
            const isFlying = phase === 'flying';
            const srcIdx = expression.sourceNames.indexOf(tok.sourceName);
            const pushDir = srcIdx === 0 ? -1 : 1;
            const flyTransform =
              expression.operator === '-'
                ? { x: [0, pushDir * 14, 0], scale: [1, 1.1, 0], opacity: [1, 0.8, 0] }
                : expression.operator === '*'
                  ? { rotate: [0, 180, 360], scale: [1, 1.1, 0], opacity: [1, 0.8, 0] }
                  : expression.operator === '/'
                    ? { y: srcIdx === 0 ? [0, -8, 0] : [0, 8, 0], scale: [1, 1.05, 0], opacity: [1, 0.8, 0] }
                    : { scale: [1, 0.6, 0], opacity: [1, 0.8, 0] };
            return (
              <motion.span
                key={idx}
                animate={isFlying ? flyTransform : { scale: 1, opacity: 1 }}
                transition={{ duration: scale(600) / 1000, ease: 'easeIn', times: [0, 0.6, 1] }}
                className="px-1.5 py-0.5 rounded border-2"
                style={{
                  backgroundColor: `${color}25`,
                  borderColor: color,
                  color: color,
                  boxShadow: `0 0 12px ${color}60`,
                }}
              >
                {formatValue(tok.sourceValue)}
              </motion.span>
            );
          }
          return <span key={idx} className="text-cyan-100/60">{tok.value}</span>;
        })}
        {phase === 'show' && expression.operator === 'mod' && (
          <motion.span
            initial={{ opacity: 0, scale: 2 }}
            animate={{ opacity: [0, 0.5, 0], scale: [2, 1, 0.5] }}
            transition={{ duration: scale(280) / 1000 }}
            className="absolute right-2 top-1 text-2xl text-purple-300/50 pointer-events-none"
          >%</motion.span>
        )}
      </motion.div>
    );
  }

  if (phase === 'merging') {
    return (
      <div className="absolute inset-0">
        {expression.operator === '/' && (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: scale(280) / 1000, ease: 'easeOut' }}
            className="absolute left-3 right-3 top-1/2 h-0.5 bg-cyan-300/60 origin-center"
            style={{ transform: 'translateY(-50%)' }}
          />
        )}
        <OperatorCollapse operator={expression.operator}>
          <motion.span
            key={valueKey(resultValue)}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.3, 1], opacity: 1 }}
            transition={{ duration: scale(500) / 1000, ease: 'easeOut', times: [0, 0.6, 1] }}
            className="block"
          >
            {formatValue(resultValue)}
          </motion.span>
        </OperatorCollapse>
      </div>
    );
  }

  return <span className="block">{formatValue(resultValue)}</span>;
}

function OperatorCollapse({ operator, children }: { operator: ParsedExpression['operator']; children: ReactNode }) {
  return (
    <motion.div
      initial={{ scale: 1, rotate: 0 }}
      animate={
        operator === '-'
          ? { x: [-6, 0], scale: [1.1, 1] }
          : operator === '*'
            ? { rotate: [0, 180, 0], scale: [1.1, 1] }
            : operator === 'mod'
              ? { scale: [1.1, 0.95, 1] }
              : { scale: [1.15, 1] }
      }
      transition={{ duration: scale(700) / 1000, ease: 'easeOut' }}
      className="absolute inset-0 flex items-center justify-center"
    >
      {children}
    </motion.div>
  );
}

function FlyChipLayer({ chips, onClear }: { chips: FlyChip[]; onClear: (id: number) => void }) {
  return (
    <div className="fixed inset-0 pointer-events-none z-[80]">
      <AnimatePresence>
        {chips.map(chip => {
          const dx = chip.toX - chip.fromX;
          const dy = chip.toY - chip.fromY;
          const arcMidY = -Math.min(80, Math.abs(dy) * 0.3);
          const display = chip.value === undefined ? '—' : typeof chip.value === 'string' ? `"${chip.value}"` : Array.isArray(chip.value) ? `[${chip.value.join(', ')}]` : String(chip.value);
          return (
            <motion.div
              key={chip.id}
              initial={{ x: chip.fromX, y: chip.fromY, scale: 0.5, opacity: 0 }}
              animate={{
                x: [chip.fromX, chip.fromX + dx * 0.5, chip.toX],
                y: [chip.fromY, chip.fromY + dy * 0.5 + arcMidY, chip.toY],
                scale: [0.5, 1.15, 1],
                opacity: [0, 1, 1, 0.9],
                rotate: [0, -8, 4, 0],
              }}
              exit={{ opacity: 0, scale: 0.3 }}
              transition={{
                duration: chip.duration / 1000,
                ease: 'easeInOut',
                times: [0, 0.4, 0.85, 1],
                onComplete: () => { chip.onArrive?.(); onClear(chip.id); },
              }}
              className="absolute top-0 left-0"
            >
              <div
                className="px-3 py-1.5 rounded-full font-mono font-bold text-base border-2 backdrop-blur-md"
                style={{
                  backgroundColor: `${chip.color}30`,
                  borderColor: chip.color,
                  color: chip.color,
                  boxShadow: `0 0 24px ${chip.color}80`,
                }}
              >
                {display}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
