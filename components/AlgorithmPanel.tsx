'use client';

import { motion } from 'framer-motion';
import { DisplayLine } from '@/lib/algorithms';
import { CodeLine } from './CodeLine';

export interface SkipRange {
  start: number;
  end: number;
  ifLine: number;
}

interface AlgorithmPanelProps {
  displayLines: DisplayLine[];
  currentLine: number;
  isExecuting: boolean;
  highlightedVariable?: string | null;
  skipRanges?: SkipRange[];
  breakpoints?: Set<number>;
  onToggleBreakpoint?: (lineIndex: number) => void;
}

export function AlgorithmPanel({
  displayLines, currentLine, isExecuting, highlightedVariable = null, skipRanges = [], breakpoints, onToggleBreakpoint,
}: AlgorithmPanelProps) {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
  };

  const isInSkippedRange = (idx: number) =>
    skipRanges.some(r => idx >= r.start && idx <= r.end);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="relative neon-card rounded-2xl p-5 flex flex-col"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <motion.span
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className="text-[#2563eb]"
          >
            ⟨/⟩
          </motion.span>
          <h3 className="text-xs font-display font-bold text-[#0f172a] uppercase tracking-widest">
            Pseudo-code
          </h3>
        </div>
        {isExecuting && (
          <motion.span
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="text-[10px] font-mono text-[#2563eb] uppercase tracking-widest"
          >
            ● LIVE
          </motion.span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin space-y-0.5 pr-1">
        {displayLines.map((line, index) => {
          const isActive = index === currentLine;
          const isPast = isExecuting && index < currentLine && currentLine >= 0 && currentLine < displayLines.length;
          const isSkipped = isInSkippedRange(index);
          const isDimmed = (isPast || isSkipped) && !isActive;
          return (
            <CodeLine
              key={index}
              code={line.code}
              lineNumber={index + 1}
              isActive={isActive}
              isDimmed={isDimmed}
              isSkipped={isSkipped}
              highlightedVariable={isActive ? highlightedVariable : null}
              index={index}
              hasBreakpoint={breakpoints?.has(index) ?? false}
              onToggleBreakpoint={() => onToggleBreakpoint?.(index)}
            />
          );
        })}
        {isExecuting && currentLine >= displayLines.length && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="px-3 py-3 text-[#15803d] font-mono text-sm flex items-center gap-2"
          >
            <motion.span
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              ✓
            </motion.span>
            <span className="neon-text-green font-display font-bold">Exécution terminée</span>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
