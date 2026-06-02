'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, useRef } from 'react';
import { scale, t } from '@/lib/animations';
import { compareValues, type ParsedCondition } from '@/lib/memoryAnimation';
import { playSound } from '@/lib/sound';

interface ConditionPopupProps {
  condition: ParsedCondition | null;
  onComplete: (branch: 'then' | 'else') => void;
  onDismiss: () => void;
}

const OPERATOR_LABELS: Record<ParsedCondition['operator'], string> = {
  '>': '>',
  '<': '<',
  '>=': '≥',
  '<=': '≤',
  '=': '=',
  '!=': '≠',
};

function formatVal(v: unknown): string {
  if (v === undefined) return '—';
  if (typeof v === 'string') return `"${v}"`;
  if (Array.isArray(v)) return `[${v.join(', ')}]`;
  return String(v);
}

export function ConditionPopup({ condition, onComplete, onDismiss }: ConditionPopupProps) {
  const [phase, setPhase] = useState<'enter' | 'duel' | 'exit'>('enter');
  const [result, setResult] = useState<boolean | null>(null);
  const completeFiredRef = useRef(false);

  useEffect(() => {
    if (!condition) return;
    completeFiredRef.current = false;
    setPhase('enter');
    setResult(null);

    const enterMs = scale(380);
    const enterTimer = setTimeout(() => {
      const evalResult = compareValues(condition.leftValue, condition.rightValue, condition.operator);
      setResult(evalResult);
      setPhase('duel');
      if (evalResult) playSound('condition_true'); else playSound('condition_false');
    }, enterMs);

    return () => clearTimeout(enterTimer);
  }, [condition]);

  useEffect(() => {
    if (phase !== 'duel' || result === null || completeFiredRef.current) return;
    const holdMs = scale(1200);
    const t1 = setTimeout(() => {
      setPhase('exit');
      const exitMs = scale(380);
      const t2 = setTimeout(() => {
        if (completeFiredRef.current) return;
        completeFiredRef.current = true;
        const branch: 'then' | 'else' = result ? 'then' : 'else';
        onComplete(branch);
      }, exitMs);
      (window as unknown as { __condExitTimer: ReturnType<typeof setTimeout> }).__condExitTimer = t2;
    }, holdMs);
    return () => clearTimeout(t1);
  }, [phase, result, onComplete]);

  return (
    <AnimatePresence onExitComplete={() => { if (!completeFiredRef.current) { completeFiredRef.current = true; onDismiss(); } }}>
      {condition && (
        <motion.div
          key="cond-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: scale(0.25) / 1000 }}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none"
        >
          <motion.div
            initial={{ y: 80, scale: 0.7, opacity: 0 }}
            animate={
              phase === 'exit'
                ? { y: 80, scale: 0.7, opacity: 0 }
                : { y: 0, scale: 1, opacity: 1 }
            }
            exit={{ y: 80, scale: 0.7, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24, mass: 0.8 }}
            className="relative w-[min(640px,90vw)] pointer-events-auto"
          >
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-cyan-500/40 via-purple-500/40 to-pink-500/40 blur-lg" />
            <div className="relative bg-[#0a0a12] border-2 border-cyan-400/60 rounded-3xl p-6 shadow-[0_0_40px_rgba(0,245,255,0.5)]">
              <div className="flex items-center gap-2 mb-4">
                <motion.span
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                  className="text-2xl"
                >⚔️</motion.span>
                <div>
                  <div className="text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest">Comparaison</div>
                  <h3 className="text-lg font-display font-black text-foreground tracking-tight">{condition.raw} <span className="text-cyan-300/60">?</span></h3>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 my-4">
                <DuelSide
                  name={condition.leftName}
                  value={formatVal(condition.leftValue)}
                  isLeft
                  isWinner={result === true}
                  isLoser={result === false}
                  showResult={phase !== 'enter' && result !== null}
                />
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0, x: phase === 'duel' && result !== null ? (result ? -10 : 10) : 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 16 }}
                  className="text-4xl font-display font-black text-cyan-300 px-3 py-2 rounded-2xl bg-cyan-500/10 border border-cyan-400/40 shadow-[0_0_18px_rgba(0,245,255,0.4)] min-w-[3rem] text-center"
                >
                  {OPERATOR_LABELS[condition.operator]}
                </motion.div>
                <DuelSide
                  name={condition.rightName}
                  value={formatVal(condition.rightValue)}
                  isLeft={false}
                  isWinner={result === false}
                  isLoser={result === true}
                  showResult={phase !== 'enter' && result !== null}
                />
              </div>

              <AnimatePresence>
                {phase !== 'enter' && result !== null && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.5 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.2 }}
                    className={`mt-4 flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl font-display font-black text-lg uppercase tracking-widest ${
                      result
                        ? 'bg-green-500/20 border-2 border-green-400/60 text-green-200 shadow-[0_0_24px_rgba(57,255,20,0.5)]'
                        : 'bg-pink-500/20 border-2 border-pink-400/60 text-pink-200 shadow-[0_0_24px_rgba(255,45,120,0.5)]'
                    }`}
                  >
                    <span className="text-2xl">{result ? '✅' : '❌'}</span>
                    <span>{result ? 'Vrai — Alors' : 'Faux — Sinon'}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DuelSide({
  name, value, isLeft, isWinner, isLoser, showResult,
}: {
  name: string;
  value: string;
  isLeft: boolean;
  isWinner: boolean;
  isLoser: boolean;
  showResult: boolean;
}) {
  return (
    <motion.div
      animate={
        !showResult
          ? { x: isLeft ? 30 : -30, opacity: 0.5, scale: 0.9 }
          : isWinner
            ? { x: 0, opacity: 1, scale: 1.2, rotate: 0 }
            : isLoser
              ? { x: isLeft ? -20 : 20, opacity: 0.4, scale: 0.7, rotate: isLeft ? -12 : 12 }
              : { x: 0, opacity: 1, scale: 1 }
      }
      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      className={`p-3 rounded-2xl border-2 ${
        showResult && isWinner
          ? 'bg-green-500/10 border-green-400/70 shadow-[0_0_24px_rgba(57,255,20,0.4)]'
          : showResult && isLoser
            ? 'bg-pink-500/5 border-pink-400/40 opacity-60'
            : 'bg-cyan-500/5 border-cyan-400/40'
      }`}
    >
      <div className="text-[10px] font-display font-bold text-cyan-300/70 uppercase tracking-widest mb-1">{name}</div>
      <div className="text-2xl font-display font-black text-foreground">{value}</div>
    </motion.div>
  );
}
