'use client';

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import type { RuntimeValue, CallFrame, LastAction } from '@/lib/codeExecutor';
import { useTheme } from '@/lib/themeProvider';
import { scale } from '@/lib/animations';

export interface VariableDeclaration {
  name: string;
  kind: 'variable' | 'constant';
  type?: string;
  initialValue?: RuntimeValue;
}

type PlaybackSpeed = 'slow' | 'normal' | 'fast';

interface MemoryPanelProps {
  memory: Record<string, RuntimeValue>;
  constants?: Record<string, RuntimeValue>;
  lastAction?: LastAction;
  declarations?: VariableDeclaration[];
  className?: string;
  callStack?: CallFrame[];
  functions?: { name: string; params: { name: string; type: string }[]; bodyStart: number; bodyEnd: number }[];
  currentLine?: number;
  onEditValue?: (name: string, newValue: RuntimeValue) => void;
  vitesse?: PlaybackSpeed;
}

const BUILT_IN_CONSTANTS = new Set(['PI', 'e']);
const BADGE_DURATION_MS = 1200;
const FILL_DURATION_S = 0.4;
const PULSE_DURATION_MS = 600;
const FLIP_DURATION_S = 0.3;
const STAGGER_DELAY_MS = 50;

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

function getAccent(value: RuntimeValue, isConstant: boolean) {
  if (isConstant) {
    return { border: 'border-[#ea580c]', bg: 'bg-[#fff7ed]', text: 'text-[#7c2d12]', glow: 'rgba(234,88,12,0.4)', badge: 'bg-[#fff7ed] text-[#7c2d12] border-[#ea580c]', fill: 'rgba(234,88,12,0.15)', solidFill: 'rgba(234,88,12,0.08)' };
  }
  if (value === undefined) {
    return { border: 'border-[#9ca3af] border-dashed', bg: 'bg-[#f3f4f6]', text: 'text-[#6b7280]', glow: 'rgba(156,163,175,0.2)', badge: 'bg-[#f3f4f6] text-[#6b7280] border-[#9ca3af]', fill: 'rgba(156,163,175,0.1)', solidFill: 'rgba(156,163,175,0.05)' };
  }
  if (typeof value === 'string') {
    return { border: 'border-[#d97706]', bg: 'bg-[#fffbeb]', text: 'text-[#78350f]', glow: 'rgba(217,119,6,0.4)', badge: 'bg-[#fffbeb] text-[#78350f] border-[#d97706]', fill: 'rgba(217,119,6,0.15)', solidFill: 'rgba(217,119,6,0.08)' };
  }
  if (Array.isArray(value)) {
    return { border: 'border-[#7c3aed]', bg: 'bg-[#f5f3ff]', text: 'text-[#3b0764]', glow: 'rgba(124,58,237,0.4)', badge: 'bg-[#f5f3ff] text-[#3b0764] border-[#7c3aed]', fill: 'rgba(124,58,237,0.15)', solidFill: 'rgba(124,58,237,0.08)' };
  }
  return { border: 'border-[#059669]', bg: 'bg-[#ecfdf5]', text: 'text-[#064e3b]', glow: 'rgba(5,150,105,0.4)', badge: 'bg-[#ecfdf5] text-[#064e3b] border-[#059669]', fill: 'rgba(5,150,105,0.15)', solidFill: 'rgba(5,150,105,0.08)' };
}

function getBadgeLabel(value: RuntimeValue, isConstant: boolean, isColorblind?: boolean): string {
  const shapes: Record<string, string> = { CONST: '◆', NUM: '●', STR: '■', ARR: '▲', VIDE: '—' };
  if (isConstant) return isColorblind ? '◆ CONST' : 'CONST';
  if (value === undefined) return isColorblind ? '— VIDE' : 'VIDE';
  if (typeof value === 'string') return isColorblind ? '■ STR' : 'STR';
  if (Array.isArray(value)) return isColorblind ? '▲ ARR' : 'ARR';
  return isColorblind ? '● NUM' : 'NUM';
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function getSpeedMultiplier(vitesse?: PlaybackSpeed): number {
  switch (vitesse) {
    case 'slow': return 2.2;
    case 'fast': return 0.4;
    default: return 1;
  }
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

interface FlyingChipData {
  id: string;
  value: RuntimeValue;
  fromRect: DOMRect;
  toRect: DOMRect;
  type: 'drop' | 'fly' | 'merge' | 'result';
  color?: string;
  onComplete?: () => void;
}

function FlyingChip({ chip, multiplier, onComplete }: { chip: FlyingChipData; multiplier: number; onComplete: () => void }) {
  const isDrop = chip.type === 'drop';
  const isFly = chip.type === 'fly';
  const isMerge = chip.type === 'merge';
  const isResult = chip.type === 'result';

  const fromX = chip.fromRect.left + chip.fromRect.width / 2;
  const fromY = chip.fromRect.top + chip.fromRect.height / 2;
  const toX = chip.toRect.left + chip.toRect.width / 2;
  const toY = chip.toRect.top + chip.toRect.height / 2;

  const springConfig = {
    stiffness: 280 / multiplier,
    damping: 22,
  };

  if (isDrop) {
    return createPortal(
      <motion.div
        initial={{ x: fromX, y: fromY - 40, opacity: 0, scale: 0.7 }}
        animate={{ x: fromX, y: fromY, opacity: 1, scale: 1 }}
        transition={{ ...springConfig, type: 'spring' }}
        onAnimationComplete={onComplete}
        className="fixed z-[100] pointer-events-none"
        style={{ left: 0, top: 0 }}
      >
        <div className="px-3 py-1.5 rounded-full bg-[#dbeafe] border-2 border-[#2563eb] text-[#0f172a] font-mono font-bold text-base shadow-[0_0_12px_rgba(37,99,235,0.3)] -translate-x-1/2 -translate-y-1/2">
          {formatValue(chip.value)}
        </div>
      </motion.div>,
      document.body
    );
  }

  if (isFly) {
    return createPortal(
      <motion.div
        initial={{ x: fromX, y: fromY, opacity: 1, scale: 1 }}
        animate={{ x: toX, y: toY, opacity: 0.85, scale: 0.95 }}
        transition={{ ...springConfig, type: 'spring', stiffness: 180 / multiplier }}
        onAnimationComplete={onComplete}
        className="fixed z-[100] pointer-events-none"
        style={{ left: 0, top: 0 }}
      >
        <div className="px-3 py-1.5 rounded-full bg-[#dbeafe] border-2 border-[#2563eb] text-[#0f172a] font-mono font-bold text-base shadow-[0_0_12px_rgba(37,99,235,0.3)] -translate-x-1/2 -translate-y-1/2">
          {formatValue(chip.value)}
        </div>
      </motion.div>,
      document.body
    );
  }

  if (isMerge) {
    return createPortal(
      <motion.div
        initial={{ x: fromX, y: fromY, opacity: 1, scale: 1 }}
        animate={{ x: toX, y: toY, opacity: [1, 1, 0], scale: [1, 1.4, 0] }}
        transition={{ duration: 0.3 * multiplier, ease: 'easeOut' }}
        onAnimationComplete={onComplete}
        className="fixed z-[100] pointer-events-none"
        style={{ left: 0, top: 0 }}
      >
        <div className="px-3 py-1.5 rounded-full bg-[#fef3c7] border-2 border-[#f59e0b] text-[#92400e] font-mono font-bold text-base shadow-[0_0_12px_rgba(245,158,11,0.3)] -translate-x-1/2 -translate-y-1/2">
          {formatValue(chip.value)}
        </div>
      </motion.div>,
      document.body
    );
  }

  if (isResult) {
    return createPortal(
      <motion.div
        initial={{ x: fromX, y: fromY, opacity: 0, scale: 0.7 }}
        animate={{ x: toX, y: toY, opacity: 1, scale: 1 }}
        transition={{ ...springConfig, type: 'spring', stiffness: 220 / multiplier, damping: 20, delay: 0.15 * multiplier }}
        onAnimationComplete={onComplete}
        className="fixed z-[100] pointer-events-none"
        style={{ left: 0, top: 0 }}
      >
        <div className="px-3 py-1.5 rounded-full bg-[#dbeafe] border-2 border-[#2563eb] text-[#0f172a] font-mono font-bold text-base shadow-[0_0_12px_rgba(37,99,235,0.3)] -translate-x-1/2 -translate-y-1/2">
          {formatValue(chip.value)}
        </div>
      </motion.div>,
      document.body
    );
  }

  return null;
}

function MergeFlash({ x, y, multiplier }: { x: number; y: number; multiplier: number }) {
  return createPortal(
    <motion.div
      initial={{ opacity: 0.8, scale: 0.5 }}
      animate={{ opacity: 0, scale: 2 }}
      transition={{ duration: 0.4 * multiplier, ease: 'easeOut' }}
      className="fixed z-[99] pointer-events-none"
      style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}
    >
      <div className="w-8 h-8 rounded-full bg-[#f59e0b] blur-sm" />
    </motion.div>,
    document.body
  );
}

function GoldFlash({ rect, multiplier }: { rect: DOMRect; multiplier: number }) {
  return createPortal(
    <motion.div
      initial={{ opacity: 0.6 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.8 * multiplier, ease: 'easeOut' }}
      className="fixed z-[98] pointer-events-none rounded-xl"
      style={{
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        boxShadow: '0 0 24px rgba(245,158,11,0.6)',
      }}
    />,
    document.body
  );
}

export function MemoryPanel({
  memory, constants = {}, lastAction, declarations = [], className = '',
  callStack, functions, currentLine, onEditValue, vitesse,
}: MemoryPanelProps) {
  const reducedMotion = useReducedMotion();
  const speedMultiplier = getSpeedMultiplier(vitesse);
  const isConstant = (name: string) => BUILT_IN_CONSTANTS.has(name) || constants[name] !== undefined;
  const cellRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [declaredVars, setDeclaredVars] = useState<Set<string>>(new Set());
  const [flyingChips, setFlyingChips] = useState<FlyingChipData[]>([]);
  const [mergeFlashes, setMergeFlashes] = useState<{ id: string; x: number; y: number }[]>([]);
  const [goldFlashes, setGoldFlashes] = useState<{ id: string; rect: DOMRect }[]>([]);
  const [pulseBoxes, setPulseBoxes] = useState<{ name: string; color: string }[]>([]);
  const [absorbBoxes, setAbsorbBoxes] = useState<Set<string>>(new Set());
  const [expressionPhases, setExpressionPhases] = useState<Record<string, 'idle' | 'showing-expression' | 'showing-substituted' | 'showing-result'>>({});
  const [expressionTexts, setExpressionTexts] = useState<Record<string, string>>({});
  const [substitutedTexts, setSubstitutedTexts] = useState<Record<string, string>>({});
  const [resultTexts, setResultTexts] = useState<Record<string, string>>({});
  const prevLastActionRef = useRef(lastAction);

  useEffect(() => {
    const initial = new Set<string>();
    for (const name of Object.keys(constants)) {
      initial.add(name);
    }
    for (const name of BUILT_IN_CONSTANTS) {
      if (memory[name] !== undefined) initial.add(name);
    }
    if (initial.size > 0) {
      setDeclaredVars(prev => new Set([...prev, ...initial]));
    }
  }, []);

  useEffect(() => {
    if (!lastAction || lastAction === prevLastActionRef.current) return;
    prevLastActionRef.current = lastAction;

    if (lastAction.type === 'declare') {
      setDeclaredVars(prev => new Set([...prev, lastAction.variableName]));
    }

    if (lastAction.type === 'assign') {
      const destRect = cellRefs.current[lastAction.variableName]?.getBoundingClientRect();
      if (!destRect) return;

      const chipId = `chip-${Date.now()}`;
      const newChip: FlyingChipData = {
        id: chipId,
        value: memory[lastAction.variableName],
        fromRect: new DOMRect(destRect.left, destRect.top - 40, destRect.width, destRect.height),
        toRect: destRect,
        type: 'drop',
      };

      setFlyingChips(prev => [...prev, newChip]);
      setTimeout(() => {
        setAbsorbBoxes(prev => new Set([...prev, lastAction.variableName]));
        setTimeout(() => {
          setAbsorbBoxes(prev => {
            const next = new Set(prev);
            next.delete(lastAction.variableName);
            return next;
          });
        }, 250 * speedMultiplier);
      }, 300 * speedMultiplier);
    }

    if (lastAction.type === 'copy' && lastAction.sourceVariable) {
      const fromEl = cellRefs.current[lastAction.sourceVariable];
      const toEl = cellRefs.current[lastAction.variableName];
      if (fromEl && toEl) {
        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toEl.getBoundingClientRect();

        setPulseBoxes(prev => [...prev, { name: lastAction.sourceVariable!, color: '#06b6d4' }]);
        setTimeout(() => {
          setPulseBoxes(prev => prev.filter(p => p.name !== lastAction.sourceVariable));
        }, 600 * speedMultiplier);

        const chipId = `chip-${Date.now()}`;
        const newChip: FlyingChipData = {
          id: chipId,
          value: memory[lastAction.sourceVariable!],
          fromRect,
          toRect,
          type: 'fly',
        };

        setFlyingChips(prev => [...prev, newChip]);
        setTimeout(() => {
          setAbsorbBoxes(prev => new Set([...prev, lastAction.variableName]));
          setTimeout(() => {
            setAbsorbBoxes(prev => {
              const next = new Set(prev);
              next.delete(lastAction.variableName);
              return next;
            });
          }, 250 * speedMultiplier);
        }, 500 * speedMultiplier);
      }
    }

    if (lastAction.type === 'expression' && lastAction.referencedVariables && lastAction.referencedVariables.length > 0) {
      const destRect = cellRefs.current[lastAction.variableName]?.getBoundingClientRect();
      if (!destRect) return;

      const refs = lastAction.referencedVariables;
      const srcRects = refs.map(name => cellRefs.current[name]?.getBoundingClientRect()).filter(Boolean) as DOMRect[];

      if (srcRects.length === 0) return;

      // Build expression text
      const expressionText = lastAction.expression || refs.join(` ${lastAction.operator || '+'} `);
      const substitutedParts = refs.map(ref => {
        const val = memory[ref];
        return val !== undefined ? formatValue(val) : ref;
      });
      const substitutedText = substitutedParts.join(` ${lastAction.operator || '+'} `);
      const resultText = formatValue(memory[lastAction.variableName]);

      // Set expression texts
      setExpressionTexts(prev => ({ ...prev, [lastAction.variableName]: expressionText }));
      setSubstitutedTexts(prev => ({ ...prev, [lastAction.variableName]: substitutedText }));
      setResultTexts(prev => ({ ...prev, [lastAction.variableName]: resultText }));

      // Start Phase 1: Show expression
      setExpressionPhases(prev => ({ ...prev, [lastAction.variableName]: 'showing-expression' }));

      // Phase 1 → Phase 2 transition
      setTimeout(() => {
        setExpressionPhases(prev => ({ ...prev, [lastAction.variableName]: 'showing-substituted' }));
      }, 600 * speedMultiplier);

      setPulseBoxes(prev => [...prev, ...refs.map(name => ({ name, color: '#f59e0b' }))]);
      setTimeout(() => {
        setPulseBoxes(prev => prev.filter(p => !refs.includes(p.name)));
      }, 600 * speedMultiplier);

      const midX = srcRects.reduce((sum, r) => sum + r.left + r.width / 2, 0) / srcRects.length;
      const midY = srcRects.reduce((sum, r) => sum + r.top + r.height / 2, 0) / srcRects.length;
      const midRect = new DOMRect(midX - 20, midY - 15, 40, 30);

      srcRects.forEach((srcRect, i) => {
        const chipId = `merge-chip-${Date.now()}-${i}`;
        const newChip: FlyingChipData = {
          id: chipId,
          value: memory[refs[i]],
          fromRect: srcRect,
          toRect: midRect,
          type: 'merge',
        };
        setFlyingChips(prev => [...prev, newChip]);
      });

      setTimeout(() => {
        setMergeFlashes(prev => [...prev, { id: `flash-${Date.now()}`, x: midX, y: midY }]);
        setTimeout(() => {
          setMergeFlashes(prev => prev.slice(1));
        }, 400 * speedMultiplier);

        const resultChipId = `result-chip-${Date.now()}`;
        const resultChip: FlyingChipData = {
          id: resultChipId,
          value: memory[lastAction.variableName],
          fromRect: midRect,
          toRect: destRect,
          type: 'result',
        };
        setFlyingChips(prev => [...prev, resultChip]);

        setTimeout(() => {
          // Phase 2 → Phase 3 transition (triggered by result chip arrival)
          setExpressionPhases(prev => ({ ...prev, [lastAction.variableName]: 'showing-result' }));

          setGoldFlashes(prev => [...prev, { id: `gold-${Date.now()}`, rect: destRect }]);
          setTimeout(() => {
            setGoldFlashes(prev => prev.slice(1));
          }, 800 * speedMultiplier);
          setAbsorbBoxes(prev => new Set([...prev, lastAction.variableName]));
          setTimeout(() => {
            setAbsorbBoxes(prev => {
              const next = new Set(prev);
              next.delete(lastAction.variableName);
              return next;
            });
            // Clear expression phase after animation completes
            setExpressionPhases(prev => ({ ...prev, [lastAction.variableName]: 'idle' }));
          }, 250 * speedMultiplier);
        }, 500 * speedMultiplier);
      }, 400 * speedMultiplier);
    }
  }, [lastAction, memory, speedMultiplier]);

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

  const visibleGlobalDecls = useMemo(() => {
    return sortedGlobalDecls.filter(d => declaredVars.has(d.name));
  }, [sortedGlobalDecls, declaredVars]);

  const visibleLocalDecls = useMemo(() => {
    return localDecls.filter(d => declaredVars.has(d.name));
  }, [localDecls, declaredVars]);

  const hasVisibleDecls = visibleGlobalDecls.length > 0 || visibleLocalDecls.length > 0;

  const handleChipComplete = useCallback((chipId: string) => {
    setFlyingChips(prev => prev.filter(c => c.id !== chipId));
  }, []);

  const renderBoxes = (decls: VariableDeclaration[], isLocal?: boolean) =>
    decls.map(decl => {
      const val = memory[decl.name];
      const constKind = decl.kind === 'constant' || isConstant(decl.name);
      const shadowed = !!(activeFunction && localVarNames.has(decl.name));
      const isExpressionTarget = lastAction?.type === 'expression' && lastAction?.variableName === decl.name;
      return (
        <MemoryBox
          key={decl.name}
          refCallback={el => { cellRefs.current[decl.name] = el; }}
          name={decl.name}
          value={val}
          isConstant={constKind}
          lastAction={lastAction?.variableName === decl.name ? lastAction : null}
          accent={getAccent(val, constKind)}
          badge={getBadgeLabel(val, constKind)}
          reducedMotion={reducedMotion}
          speedMultiplier={speedMultiplier}
          isLocal={isLocal}
          isShadowed={shadowed}
          onEditValue={onEditValue}
          isPulsing={pulseBoxes.some(p => p.name === decl.name)}
          pulseColor={pulseBoxes.find(p => p.name === decl.name)?.color}
          isAbsorbing={absorbBoxes.has(decl.name)}
          expressionPhase={isExpressionTarget ? expressionPhases[decl.name] : undefined}
          expressionText={isExpressionTarget ? expressionTexts[decl.name] : undefined}
          substitutedText={isExpressionTarget ? substitutedTexts[decl.name] : undefined}
          resultText={isExpressionTarget ? resultTexts[decl.name] : undefined}
          isExpressionTarget={isExpressionTarget}
        />
      );
    });

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className={`relative rounded-2xl p-5 flex flex-col overflow-hidden ${className}`}
        data-tour="memory-panel"
        style={{ background: '#ffffff' }}
      >
        <div className="absolute inset-0 pointer-events-none rounded-2xl border border-[#d1d5db]" />

        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="flex items-center gap-2">
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-lg"
            >
              💾
            </motion.span>
            <h3 className="text-xs font-display font-bold text-[#0f172a] uppercase tracking-widest">
              Mémoire Vive
            </h3>
          </div>
          <span className="text-[10px] font-mono text-[#6b7280] uppercase tracking-widest">
            {sortedGlobalDecls.length + localDecls.length} slot{(sortedGlobalDecls.length + localDecls.length) > 1 ? 's' : ''}
          </span>
        </div>
        {!hasVisibleDecls ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[#9ca3af] text-sm italic font-mono relative z-10"
          >
            ⏳ Aucune variable déclarée
          </motion.p>
        ) : (
          <LayoutGroup>
            {activeFunction && visibleLocalDecls.length > 0 && (
              <div className="mb-3 relative z-10">
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[10px] font-display font-bold text-[#92400e] uppercase tracking-widest border border-[#d97706] px-1.5 py-0.5 rounded bg-[#fffbeb]">
                    🔧 {activeFunction.name}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-100/40">— scope local</span>
                </div>
                <motion.div layout className="grid grid-cols-2 gap-3 flex-1 overflow-y-auto scrollbar-thin pr-1">
                  <AnimatePresence mode="popLayout" initial={true}>
                    {renderBoxes(visibleLocalDecls, true)}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
            {visibleGlobalDecls.length > 0 && (
              <div className="relative z-10">
                {activeFunction && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="text-[10px] font-display font-bold text-[#0f172a] uppercase tracking-widest">🌐 Global</span>
                    <span className="text-[10px] font-mono text-[#6b7280]">— {visibleGlobalDecls.length} variable{visibleGlobalDecls.length > 1 ? 's' : ''}</span>
                  </div>
                )}
                <motion.div layout className="grid grid-cols-2 gap-3 flex-1 overflow-y-auto scrollbar-thin pr-1">
                  <AnimatePresence mode="popLayout" initial={true}>
                    {renderBoxes(visibleGlobalDecls)}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
          </LayoutGroup>
        )}
      </motion.div>

      <AnimatePresence>
        {flyingChips.map(chip => (
          <FlyingChip
            key={chip.id}
            chip={chip}
            multiplier={speedMultiplier}
            onComplete={() => handleChipComplete(chip.id)}
          />
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {mergeFlashes.map(flash => (
          <MergeFlash key={flash.id} x={flash.x} y={flash.y} multiplier={speedMultiplier} />
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {goldFlashes.map(flash => (
          <GoldFlash key={flash.id} rect={flash.rect} multiplier={speedMultiplier} />
        ))}
      </AnimatePresence>
    </>
  );
}

interface MemoryBoxProps {
  name: string;
  value: RuntimeValue;
  isConstant: boolean;
  lastAction: LastAction;
  accent: ReturnType<typeof getAccent>;
  badge: string;
  reducedMotion: boolean;
  speedMultiplier: number;
  isLocal?: boolean;
  isShadowed?: boolean;
  onEditValue?: (name: string, newValue: RuntimeValue) => void;
  isPulsing?: boolean;
  pulseColor?: string;
  isAbsorbing?: boolean;
  refCallback: (el: HTMLDivElement | null) => void;
  expressionPhase?: 'idle' | 'showing-expression' | 'showing-substituted' | 'showing-result';
  expressionText?: string;
  substitutedText?: string;
  resultText?: string;
  isExpressionTarget?: boolean;
}

function MemoryBox({
  name, value, isConstant, lastAction, accent, badge, reducedMotion, speedMultiplier,
  isLocal, isShadowed, onEditValue, isPulsing, pulseColor, isAbsorbing, refCallback,
  expressionPhase, expressionText, substitutedText, resultText, isExpressionTarget,
}: MemoryBoxProps) {
  const { theme } = useTheme();
  const [phase, setPhase] = useState<'idle' | 'filling' | 'pulsing' | 'flipping-out' | 'flipping-in' | 'shaking'>('idle');
  const [showBadge, setShowBadge] = useState<'none' | 'check' | 'lock'>('none');
  const [displayValue, setDisplayValue] = useState(value);
  const [pulseCount, setPulseCount] = useState(0);
  const [lockBorder, setLockBorder] = useState(isConstant && value !== undefined);
  const [goldFlash, setGoldFlash] = useState(false);
  const [shimmer, setShimmer] = useState(isConstant && value === undefined);
  const prevActionRef = useRef(lastAction);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const hasValue = displayValue !== undefined;
  const showGhostNull = !hasValue && !isConstant;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms * speedMultiplier);
    timersRef.current.push(t);
    return t;
  }, [speedMultiplier]);

  useEffect(() => {
    if (!lastAction || lastAction === prevActionRef.current) return;
    prevActionRef.current = lastAction;
    clearTimers();

    if (lastAction.type === 'declare') {
      if (isConstant) {
        setShimmer(true);
        schedule(() => setShimmer(false), 600);
      }
      return;
    }

    if (lastAction.type === 'assign') {
      setDisplayValue(value);
      if (reducedMotion) {
        if (isConstant) {
          setShowBadge('lock');
          setLockBorder(true);
        } else {
          setShowBadge('check');
          schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
        }
      } else {
        setPhase('filling');
        schedule(() => {
          setPhase('idle');
          if (isConstant) {
            setShowBadge('lock');
            schedule(() => { setPhase('shaking'); schedule(() => setPhase('idle'), 250); }, 50);
            setLockBorder(true);
          } else {
            setShowBadge('check');
            schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
          }
        }, FILL_DURATION_S * 1000);
      }
      return;
    }

    if (lastAction.type === 'update') {
      if (reducedMotion) {
        setDisplayValue(value);
        setShowBadge('check');
        schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
      } else {
        setPhase('flipping-out');
        schedule(() => {
          setDisplayValue(value);
          setPhase('flipping-in');
          schedule(() => {
            setPhase('filling');
            schedule(() => {
              setPhase('idle');
              setShowBadge('check');
              schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
            }, FILL_DURATION_S * 1000);
          }, FLIP_DURATION_S * 1000);
        }, FLIP_DURATION_S * 1000);
      }
      return;
    }

    if (lastAction.type === 'copy') {
      if (lastAction.sourceVariable && name !== lastAction.sourceVariable) {
        if (reducedMotion) {
          setDisplayValue(value);
          setShowBadge('check');
          schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
        } else {
          setTimeout(() => {
            setDisplayValue(value);
            setPhase('filling');
            schedule(() => {
              setPhase('idle');
              setShowBadge('check');
              schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
            }, FILL_DURATION_S * 1000);
          }, 500 * speedMultiplier);
        }
      } else if (lastAction.sourceVariable === name) {
        setPulseCount(c => c + 1);
        setPhase('pulsing');
        schedule(() => setPhase('idle'), PULSE_DURATION_MS);
      }
      return;
    }

    if (lastAction.type === 'expression') {
      const isReferenced = lastAction.referencedVariables?.includes(name);
      if (isReferenced) {
        const refIndex = lastAction.referencedVariables?.indexOf(name) ?? 0;
        if (!reducedMotion) {
          schedule(() => {
            setPulseCount(c => c + 1);
            setPhase('pulsing');
            schedule(() => setPhase('idle'), PULSE_DURATION_MS);
          }, refIndex * STAGGER_DELAY_MS);
        }
      } else {
        if (reducedMotion) {
          setDisplayValue(value);
          setShowBadge('check');
          schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
        } else {
          setPhase('filling');
          schedule(() => {
            setPhase('idle');
            setShowBadge('check');
            setGoldFlash(true);
            schedule(() => setGoldFlash(false), 800);
            schedule(() => setShowBadge('none'), BADGE_DURATION_MS);
          }, FILL_DURATION_S * 1000);
        }
      }
      return;
    }
  }, [lastAction, name, value, isConstant, reducedMotion, clearTimers, schedule, speedMultiplier]);

  useEffect(() => {
    if (isAbsorbing && !reducedMotion) {
      setPhase('idle');
    }
  }, [isAbsorbing, reducedMotion]);

  useEffect(() => {
    if (isPulsing && !reducedMotion) {
      setPulseCount(c => c + 1);
      setPhase('pulsing');
      schedule(() => setPhase('idle'), PULSE_DURATION_MS);
    }
  }, [isPulsing, pulseColor, reducedMotion, schedule]);

  const fillTrans = reducedMotion ? { duration: 0 } : { duration: FILL_DURATION_S * speedMultiplier, ease: 'easeOut' as const };
  const flipTrans = reducedMotion ? { duration: 0 } : { duration: FLIP_DURATION_S * speedMultiplier };
  const springTrans = reducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 300, damping: 20 };
  const absorbTrans = reducedMotion ? { duration: 0 } : { type: 'tween' as const, duration: 0.3, ease: [0.34, 1.56, 0.64, 1] as const };

  return (
    <motion.div
      ref={refCallback}
      layout
      initial={{ opacity: 0, scale: 0, rotateX: -45 }}
      animate={{
        opacity: 1,
        scale: isAbsorbing ? [1, 1.06, 1] : 1,
        rotateX: 0,
        boxShadow: phase === 'filling' ? `${accent.glow.replace('0.4', '0.25')}` : (
          isPulsing && pulseColor ? `0 0 0 3px ${pulseColor}` : (
            !hasValue && !isConstant ? `0 0 0 1px ${accent.glow.replace('0.4', '0.1')}` : 'none'
          )
        ),
        x: phase === 'shaking' ? [0, -2, 2, -2, 0] : 0,
      }}
      exit={{ opacity: 0, scale: 0.5, rotateX: 45, transition: { duration: 0.3 } }}
      transition={
        phase === 'shaking' ? { duration: 0.25 } :
        isAbsorbing ? { scale: absorbTrans, opacity: springTrans, rotateX: springTrans, boxShadow: springTrans, x: springTrans } :
        springTrans
      }
      whileHover={!isConstant && hasValue ? { y: -2, scale: 1.02, boxShadow: `0 0 20px ${accent.glow}` } : undefined}
      style={{
        transformPerspective: 600,
        transformOrigin: 'center',
        rotateY: phase === 'flipping-out' ? 180 : phase === 'flipping-in' ? 0 : 0,
        scale: phase === 'flipping-out' || phase === 'flipping-in' ? 0.95 : 1,
      }}
      className={`relative p-3 rounded-xl border overflow-hidden ${
        isConstant
          ? 'bg-[#fff7ed] border-[#ea580c]'
          : hasValue
            ? `${accent.bg} ${accent.border}`
            : 'bg-[#f3f4f6] border-dashed border-[#9ca3af]'
      } ${isLocal ? 'border-l-2 border-l-[#d97706]' : ''} ${isShadowed ? 'opacity-40' : ''} ${lockBorder ? 'ring-2 ring-[#d97706]' : ''}`}
    >
      {shimmer && isConstant && (
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none"
        />
      )}

      {phase === 'filling' && (
        <motion.div
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={fillTrans}
          style={{ originY: 1, backgroundColor: accent.fill }}
          className="absolute inset-0 rounded-xl pointer-events-none"
        />
      )}

      {(phase === 'pulsing' || isPulsing) && (
        <motion.div
          key={pulseCount}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.5, 0], scale: [0.8, 1.3, 1.5] }}
          transition={{ duration: PULSE_DURATION_MS / 1000 * speedMultiplier, ease: 'easeOut' }}
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ background: `radial-gradient(circle, ${pulseColor || accent.glow} 0%, transparent 70%)` }}
        />
      )}

      {goldFlash && (
        <motion.div
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.8 * speedMultiplier, ease: 'easeOut' }}
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ boxShadow: '0 0 24px rgba(245,158,11,0.6)' }}
        />
      )}

      <div className="flex items-center justify-between mb-1.5 relative z-10">
        <motion.span layout="position" className={`font-mono font-bold text-sm ${isConstant ? 'text-[#7c2d12]' : accent.text}`}>
          {isConstant && <span className="text-[#ea580c] mr-1">⚙</span>}
          {name}
        </motion.span>
        {hasValue && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
            className={`text-[9px] font-display font-bold uppercase tracking-widest px-1.5 py-0.5 rounded border flex items-center ${accent.badge}`}
          >
            <TypeIcon type={badge} isConstant={isConstant} />
            {badge}
          </motion.span>
        )}
      </div>

      <div className={`text-base font-bold font-mono min-h-[1.5em] relative z-10 ${hasValue ? (isConstant ? 'text-[#7c2d12]' : 'text-foreground') : 'text-[#9ca3af]'}`}>
        {!hasValue && !isConstant && showGhostNull && (
          <motion.span
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            className="italic text-xs tracking-widest uppercase"
          >
            NULL
          </motion.span>
        )}
        {isExpressionTarget && expressionPhase !== 'idle' && expressionPhase !== undefined ? (
          <AnimatePresence mode="wait">
            {expressionPhase === 'showing-expression' && expressionText && (
              <motion.span
                key="expression"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3 * speedMultiplier }}
                className="block text-sm"
              >
                {expressionText}
              </motion.span>
            )}
            {expressionPhase === 'showing-substituted' && substitutedText && (
              <motion.span
                key="substituted"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3 * speedMultiplier }}
                className="block text-sm"
              >
                {substitutedText.split(/(\d+\.?\d*)/).map((part, i) => {
                  const isNumber = /^\d+\.?\d*$/.test(part);
                  return (
                    <motion.span
                      key={i}
                      initial={isNumber ? { color: '#06b6d4' } : undefined}
                      animate={isNumber ? { color: 'inherit' } : undefined}
                      transition={{ duration: 0.4 * speedMultiplier }}
                    >
                      {part}
                    </motion.span>
                  );
                })}
              </motion.span>
            )}
            {expressionPhase === 'showing-result' && resultText && (
              <motion.span
                key="result"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3 * speedMultiplier }}
                className="block text-sm"
              >
                <motion.span
                  initial={{ color: '#f59e0b' }}
                  animate={{ color: 'inherit' }}
                  transition={{ duration: 0.4 * speedMultiplier }}
                >
                  {resultText}
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        ) : hasValue && onEditValue && !isConstant ? (
          <EditableValue name={name} value={displayValue} onEditValue={onEditValue} reducedMotion={reducedMotion} />
        ) : hasValue ? (
          <AnimatePresence mode="wait">
            <motion.span
              key={valueKey(displayValue)}
              initial={reducedMotion ? {} : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: 0.15, duration: 0.3 }}
              className="block"
            >
              {formatValue(displayValue)}
            </motion.span>
          </AnimatePresence>
        ) : null}
      </div>

      <div className="absolute top-1 right-1 z-20">
        <AnimatePresence mode="wait">
          {showBadge === 'check' && (
            <motion.span
              key="check"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: [0, 1.3, 1], rotate: 0 }}
              exit={{ scale: 0, rotate: 30 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
              className="text-[#059669] text-sm font-bold"
            >
              ✓
            </motion.span>
          )}
          {showBadge === 'lock' && (
            <motion.span
              key="lock"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', bounce: 0.5 }}
              className="text-[#d97706] text-sm"
            >
              🔒
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function EditableValue({ name, value, onEditValue, reducedMotion }: {
  name: string; value: RuntimeValue; onEditValue: (name: string, newValue: RuntimeValue) => void; reducedMotion: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  const parseValue = (raw: string): RuntimeValue => {
    const trimmed = raw.trim();
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return parseFloat(trimmed);
    if (/^"[^"]*"$/.test(trimmed)) return trimmed.slice(1, -1);
    if (/^\[.*\]$/.test(trimmed)) {
      try {
        const inner = trimmed.slice(1, -1).trim();
        if (!inner) return [];
        const parts = inner.split(',').map(s => s.trim());
        const allNumbers = parts.every(p => /^-?\d+(\.\d+)?$/.test(p));
        if (allNumbers) return parts.map(p => parseFloat(p));
        return parts.join(',');
      } catch { return trimmed; }
    }
    return trimmed;
  };

  const handleSubmit = () => {
    onEditValue(name, parseValue(editValue));
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
    if (e.key === 'Escape') setEditing(false);
  };

  if (editing) {
    return (
      <motion.span
        key="edit"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <input
          autoFocus
          value={editValue}
          onChange={e => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSubmit}
          className="w-full bg-white border border-[#d1d5db] rounded px-1.5 py-0.5 font-mono text-sm text-[#0f172a] outline-none focus:border-[#2563eb]"
        />
      </motion.span>
    );
  }

  return (
    <span onClick={() => { setEditValue(formatValue(value)); setEditing(true); }} className="cursor-pointer group">
      {formatValue(value)}
      <span className="ml-1 opacity-0 group-hover:opacity-50 text-[#6b7280] text-xs">✏️</span>
    </span>
  );
}
