'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';

interface DiffLine {
  type: 'same' | 'added' | 'removed';
  leftLine: string;
  rightLine: string;
  leftNum: number;
  rightNum: number;
}

interface DiffViewProps {
  leftCode: string;
  rightCode: string;
  leftLabel: string;
  rightLabel: string;
  show: boolean;
  onClose: () => void;
}

function computeDiff(left: string, right: string): DiffLine[] {
  const leftLines = left.split('\n');
  const rightLines = right.split('\n');
  const result: DiffLine[] = [];
  const maxLen = Math.max(leftLines.length, rightLines.length);
  
  const lcs: number[][] = Array.from({ length: leftLines.length + 1 }, () => 
    Array(rightLines.length + 1).fill(0)
  );
  
  for (let i = 1; i <= leftLines.length; i++) {
    for (let j = 1; j <= rightLines.length; j++) {
      if (leftLines[i - 1] === rightLines[j - 1]) {
        lcs[i][j] = lcs[i - 1][j - 1] + 1;
      } else {
        lcs[i][j] = Math.max(lcs[i - 1][j], lcs[i][j - 1]);
      }
    }
  }
  
  let i = leftLines.length;
  let j = rightLines.length;
  const temp: DiffLine[] = [];
  
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && leftLines[i - 1] === rightLines[j - 1]) {
      temp.push({ type: 'same', leftLine: leftLines[i - 1], rightLine: rightLines[j - 1], leftNum: i, rightNum: j });
      i--; j--;
    } else if (j > 0 && (i === 0 || lcs[i][j - 1] >= lcs[i - 1][j])) {
      temp.push({ type: 'added', leftLine: '', rightLine: rightLines[j - 1], leftNum: 0, rightNum: j });
      j--;
    } else if (i > 0) {
      temp.push({ type: 'removed', leftLine: leftLines[i - 1], rightLine: '', leftNum: i, rightNum: 0 });
      i--;
    }
  }
  
  return temp.reverse();
}

export function DiffView({ leftCode, rightCode, leftLabel, rightLabel, show, onClose }: DiffViewProps) {
  const diff = useMemo(() => computeDiff(leftCode, rightCode), [leftCode, rightCode]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 250, damping: 22 }}
            className="neon-card rounded-2xl p-5 w-[800px] max-w-[95vw] max-h-[85vh] flex flex-col shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-lg">📋</span>
                <h3 className="text-lg font-display font-bold text-cyan-300 uppercase tracking-widest">Diff</h3>
              </div>
              <NeonButton variant="ghost" size="sm" onClick={onClose}>✕ Fermer</NeonButton>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3 shrink-0">
              <div className="text-center text-xs font-display font-bold text-pink-300 uppercase tracking-wider bg-pink-500/10 rounded-lg py-1.5 border border-pink-400/30">
                ← {leftLabel}
              </div>
              <div className="text-center text-xs font-display font-bold text-green-300 uppercase tracking-wider bg-green-500/10 rounded-lg py-1.5 border border-green-400/30">
                → {rightLabel}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin">
              <div className="grid grid-cols-2 gap-0 font-mono text-xs leading-relaxed">
                <div className="space-y-0">
                  {diff.map((line, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start px-2 py-0.5 ${
                        line.type === 'removed' ? 'bg-pink-500/15 text-pink-200/90' :
                        line.type === 'same' ? 'text-cyan-100/50' : ''
                      }`}
                    >
                      <span className="w-6 text-right text-cyan-100/20 shrink-0 mr-2 select-none">
                        {line.type === 'removed' || line.type === 'same' ? line.leftNum : ''}
                      </span>
                      <span className="truncate">{line.type === 'removed' ? '− ' : ''}{line.leftLine || ' '}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-0">
                  {diff.map((line, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start px-2 py-0.5 ${
                        line.type === 'added' ? 'bg-green-500/15 text-green-200/90' :
                        line.type === 'same' ? 'text-cyan-100/50' : ''
                      }`}
                    >
                      <span className="w-6 text-right text-cyan-100/20 shrink-0 mr-2 select-none">
                        {line.type === 'added' || line.type === 'same' ? line.rightNum : ''}
                      </span>
                      <span className="truncate">{line.type === 'added' ? '+ ' : ''}{line.rightLine || ' '}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[10px] text-cyan-100/40 font-mono mt-3 shrink-0 pt-3 border-t border-cyan-500/10">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-pink-500/40" /> Supprimé</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-green-500/40" /> Ajouté</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-cyan-500/10" /> Identique</span>
              <span className="ml-auto">{diff.filter(l => l.type !== 'same').length} changement{diff.filter(l => l.type !== 'same').length > 1 ? 's' : ''}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
