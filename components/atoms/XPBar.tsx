'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface XPBarProps {
  current: number;
  max: number;
  label?: string;
  level?: number;
}

export function XPBar({ current, max, label, level }: XPBarProps) {
  const [width, setWidth] = useState(0);
  const pct = Math.min(100, (current / max) * 100);

  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), 80);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5 px-1">
        {level !== undefined && (
          <div className="flex items-center gap-2">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 14 }}
              className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-[11px] font-display font-bold text-black shadow-[0_0_12px_rgba(0,245,255,0.6)]"
            >
              {level}
            </motion.div>
            <span className="text-xs font-display font-semibold text-cyan-300 tracking-wide">NIVEAU {level}</span>
          </div>
        )}
        {label && (
          <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{label}</span>
        )}
        <span className="text-xs font-mono font-bold text-cyan-300">
          {current}<span className="text-muted-foreground/60">/{max}</span> XP
        </span>
      </div>
      <div className="relative h-3 bg-black/60 rounded-full overflow-hidden border border-cyan-500/20 shadow-[inset_0_0_8px_rgba(0,0,0,0.6)]">
        <motion.div
          className="absolute inset-y-0 left-0 xp-bar-fill rounded-full"
          initial={{ width: '0%' }}
          animate={{ width: `${width}%` }}
          transition={{ type: 'spring', stiffness: 80, damping: 18, mass: 0.6 }}
        />
        <div className="absolute inset-0 pointer-events-none">
          <div className="h-full w-full bg-[repeating-linear-gradient(45deg,transparent_0,transparent_8px,rgba(0,0,0,0.18)_8px,rgba(0,0,0,0.18)_10px)]" />
        </div>
      </div>
    </div>
  );
}
