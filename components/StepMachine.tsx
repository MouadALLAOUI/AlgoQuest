'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useMemo } from 'react';
import type { CallFrame } from '@/lib/codeExecutor';
import type { FunctionDef } from '@/lib/codeParser';

interface StepMachineProps {
  currentLine: number | undefined;
  callStack: CallFrame[];
  codeLines: string[];
  memory: Record<string, unknown>;
  functions: FunctionDef[];
}

interface StepFrame {
  name: string;
  line: number;
  variables: Record<string, unknown>;
}

function buildDisplayStack(
  callStack: CallFrame[],
  currentLine: number,
  functions: FunctionDef[],
  memory: Record<string, unknown>
): StepFrame[] {
  const frames: StepFrame[] = [];

  for (let i = 0; i < callStack.length; i++) {
    const frame = callStack[i];

    let lineInFunction: number;
    if (i < callStack.length - 1) {
      lineInFunction = callStack[i + 1].returnLine;
    } else {
      lineInFunction = currentLine;
    }

    const fn = functions.find(
      (f) => lineInFunction >= f.bodyStart && lineInFunction < f.bodyEnd
    );

    frames.push({
      name: fn ? fn.name : '?',
      line: i === callStack.length - 1 ? currentLine : frame.returnLine,
      variables: (i === callStack.length - 1
        ? memory
        : frame.memory) as Record<string, unknown>,
    });
  }

  return frames;
}

export function StepMachine({
  currentLine,
  callStack,
  codeLines,
  memory,
  functions,
}: StepMachineProps) {
  const displayFrames = useMemo(
    () => buildDisplayStack(callStack, currentLine ?? 0, functions, memory),
    [callStack, currentLine, functions, memory]
  );

  const visibleLines = useMemo(() => {
    if (currentLine === undefined || !codeLines.length) return [];
    const start = Math.max(0, currentLine - 3);
    const end = Math.min(codeLines.length - 1, currentLine + 3);
    return codeLines.slice(start, end + 1).map((line, i) => ({
      lineNumber: start + i + 1,
      content: line,
      isCurrent: start + i === currentLine,
    }));
  }, [currentLine, codeLines]);

  if (currentLine === undefined) return null;

  return (
    <div className="rounded-xl border border-cyan-400/20 bg-[#0d0d1a]/80 backdrop-blur-sm overflow-hidden">
      <div className="px-3 py-2 border-b border-cyan-400/20 flex items-center gap-2">
        <span className="text-lg">⚙️</span>
        <span className="text-xs font-semibold text-cyan-300 uppercase tracking-widest">
          Machine pas à pas
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
        <div>
          <h4 className="text-xs uppercase tracking-widest text-amber-400/70 font-semibold mb-2">
            Pile d'appels
          </h4>
          <AnimatePresence mode="popLayout">
            {displayFrames.length === 0 ? (
              <div className="text-xs text-cyan-100/40 italic px-2">
                Aucun appel en cours
              </div>
            ) : (
              [...displayFrames].reverse().map((frame, i) => (
                <motion.div
                  key={frame.name + i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  className={`mb-1.5 px-3 py-2 rounded-lg text-xs font-mono border ${
                    i === displayFrames.length - 1
                      ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200'
                      : 'border-white/5 bg-white/5 text-cyan-100/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {i === displayFrames.length - 1 && (
                      <motion.span
                        animate={{ opacity: [1, 0.3, 1] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0"
                      />
                    )}
                    <span className="font-bold">{frame.name}</span>
                    <span className="text-cyan-100/40">ligne {frame.line + 1}</span>
                  </div>
                  {Object.keys(frame.variables).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {Object.entries(frame.variables).map(([k, v]) => (
                        <span
                          key={k}
                          className="text-[10px] px-1 py-0.5 rounded bg-white/5 text-cyan-100/50"
                        >
                          {k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest text-green-400/70 font-semibold mb-2">
            Pointeur d'instruction
          </h4>
          <div className="space-y-0.5">
            {visibleLines.map((line) => (
              <div
                key={line.lineNumber}
                className={`relative px-3 py-1.5 rounded text-xs font-mono transition-all duration-300 ${
                  line.isCurrent
                    ? 'bg-green-400/15 text-green-200 border-l-2 border-green-400'
                    : 'text-cyan-100/40 border-l-2 border-transparent'
                }`}
              >
                {line.isCurrent && (
                  <motion.div
                    layoutId="instruction-pointer"
                    className="absolute left-0 top-1/2 -translate-y-1/2 -ml-1.5 w-2 h-2 bg-green-400 rounded-full"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
                <span className="text-[10px] text-cyan-100/30 mr-2 select-none">
                  {line.lineNumber}
                </span>
                {line.content || ' '}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
