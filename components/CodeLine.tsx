'use client';

import { motion } from 'framer-motion';
import { highlightLine, segmentToClassName } from '@/lib/highlight';

interface CodeLineProps {
  code: string;
  lineNumber?: number;
  isActive?: boolean;
  isDimmed?: boolean;
  isSkipped?: boolean;
  isAnalyzing?: boolean;
  isAnalyzedOk?: boolean;
  isError?: boolean;
  highlightedVariable?: string | null;
  index?: number;
  hasBreakpoint?: boolean;
  onToggleBreakpoint?: () => void;
}

export function CodeLine({
  code, lineNumber, isActive, isDimmed, isSkipped, isAnalyzing, isAnalyzedOk, isError, highlightedVariable, index = 0, hasBreakpoint, onToggleBreakpoint,
}: CodeLineProps) {
  const segments = highlightLine(code);

  let bgClass = '';
  let errorShake = false;
  if (isError) {
    bgClass = 'line-error-shake';
    errorShake = true;
  } else if (isAnalyzing) {
    bgClass = 'bg-emerald-500/15 border-l-2 border-emerald-400';
  } else if (isAnalyzedOk) {
    bgClass = 'bg-emerald-500/5 border-l-2 border-emerald-500/30';
  } else if (isActive) {
    bgClass = 'line-active-pulse';
  } else if (isSkipped) {
    bgClass = 'line-skipped-branch';
  } else if (isDimmed) {
    bgClass = 'line-past-dim';
  } else {
    bgClass = 'hover:bg-cyan-500/5';
  }

  const tokenRegex = highlightedVariable
    ? new RegExp(`\\b${highlightedVariable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{
        opacity: isDimmed ? 0.4 : 1,
        x: errorShake ? [-4, 4, -4, 4, 0] : 0,
      }}
      transition={{
        opacity: { duration: 0.3, delay: Math.min(index * 0.04, 0.4) },
        x: errorShake ? { duration: 0.45, ease: 'easeInOut' } : { duration: 0 },
        layout: { duration: 0.2 },
      }}
      className={`px-3 py-1.5 rounded-md font-mono text-sm leading-[1.6em] flex items-center ${bgClass}`}
    >
      {lineNumber !== undefined && (
        <span
          className="text-cyan-100/30 mr-3 text-xs select-none inline-block w-8 text-right font-mono cursor-pointer relative"
          onClick={onToggleBreakpoint}
          title="Cliquer pour basculer le point d'arrêt"
        >
          {hasBreakpoint && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-pink-400 drop-shadow-[0_0_6px_rgba(255,45,120,0.9)] text-sm leading-none">
              ●
            </span>
          )}
          <span className="ml-4">{lineNumber.toString().padStart(2, '0')}</span>
        </span>
      )}
      <span className={isActive ? 'text-cyan-100' : 'text-cyan-100/80'}>
        {segments.length === 0 || code.trim() === '' ? (
          <span className="opacity-0"> </span>
        ) : (
          renderSegmentsWithHighlight(segments, tokenRegex, isActive ?? false)
        )}
      </span>
    </motion.div>
  );
}

function renderSegmentsWithHighlight(
  segments: ReturnType<typeof highlightLine>,
  regex: RegExp | null,
  isActive: boolean
) {
  if (!regex) {
    return segments.map((seg, i) => (
      <span key={i} className={segmentToClassName(seg.type)}>
        {seg.text}
      </span>
    ));
  }

  const result: React.ReactNode[] = [];
  let key = 0;
  for (const seg of segments) {
    if (seg.type !== 'variable' && seg.type !== 'plain') {
      result.push(
        <span key={key++} className={segmentToClassName(seg.type)}>
          {seg.text}
        </span>
      );
      continue;
    }
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g');
    while ((match = re.exec(seg.text)) !== null) {
      if (match.index > lastIndex) {
        result.push(
          <span key={key++} className={segmentToClassName(seg.type)}>
            {seg.text.slice(lastIndex, match.index)}
          </span>
        );
      }
      result.push(
        <span
          key={key++}
          className="syntax-variable-active"
        >
          {match[0]}
        </span>
      );
      lastIndex = match.index + match[0].length;
      if (match[0].length === 0) re.lastIndex++;
    }
    if (lastIndex < seg.text.length) {
      result.push(
        <span key={key++} className={segmentToClassName(seg.type)}>
          {seg.text.slice(lastIndex)}
        </span>
      );
    }
  }
  return result;
}
