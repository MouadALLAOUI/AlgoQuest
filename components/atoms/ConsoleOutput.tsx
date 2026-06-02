'use client';

import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConsoleOutputProps {
  outputs: string[];
  speed?: number;
  className?: string;
}

export function ConsoleOutput({ outputs, speed = 18, className = '' }: ConsoleOutputProps) {
  const [typedLines, setTypedLines] = useState<Map<number, { text: string; done: boolean }>>(new Map());
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (outputs.length < prevCountRef.current) {
      setTypedLines(new Map());
      prevCountRef.current = 0;
    }
    if (outputs.length > prevCountRef.current) {
      for (let i = prevCountRef.current; i < outputs.length; i++) {
        const line = outputs[i];
        let idx = 0;
        const id = setInterval(() => {
          idx += 1;
          setTypedLines(prev => {
            const next = new Map(prev);
            const current = next.get(i);
            next.set(i, { text: line.slice(0, idx), done: idx >= line.length });
            return next;
          });
          if (idx >= line.length) clearInterval(id);
        }, speed);
      }
      prevCountRef.current = outputs.length;
    }
  }, [outputs, speed]);

  return (
    <div className={`bg-black/60 border border-green-500/30 rounded-xl font-mono text-sm shadow-[0_0_20px_rgba(57,255,20,0.1),inset_0_0_20px_rgba(0,0,0,0.5)] overflow-hidden ${className}`}>
      <div className="flex items-center gap-2 px-3 py-2 border-b border-green-500/15 bg-green-500/5">
        <span className="w-2.5 h-2.5 rounded-full bg-pink-500/70" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
        <span className="ml-2 text-[10px] font-display font-bold text-green-300/70 uppercase tracking-widest">console</span>
        <motion.span
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
          className="ml-auto w-1.5 h-3.5 bg-green-400/80"
        />
      </div>
      <div className="p-3 space-y-1 max-h-40 overflow-y-auto scrollbar-thin">
        <AnimatePresence initial={false}>
          {outputs.map((line, i) => {
            const typed = typedLines.get(i);
            const display = typed?.text ?? '';
            const isDone = typed?.done ?? false;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2 text-green-200"
              >
                <span className="text-green-500/60 select-none shrink-0">$</span>
                <span className="flex-1 break-all">
                  {display}
                  {!isDone && (
                    <motion.span
                      animate={{ opacity: [1, 0, 1] }}
                      transition={{ duration: 0.7, repeat: Infinity }}
                      className="inline-block w-2 h-3.5 bg-green-400 align-middle ml-0.5"
                    />
                  )}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {outputs.length === 0 && (
          <div className="text-green-300/30 italic text-xs">En attente de sortie…</div>
        )}
      </div>
    </div>
  );
}
