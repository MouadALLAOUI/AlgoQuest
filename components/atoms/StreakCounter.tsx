'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface StreakCounterProps {
  current: number;
  best: number;
  className?: string;
}

export function StreakCounter({ current, best, className = '' }: StreakCounterProps) {
  if (current === 0) {
    return null;
  }
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 250, damping: 18 }}
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
        bg-gradient-to-r from-orange-500/15 via-pink-500/15 to-purple-500/15
        border border-orange-400/30 shadow-[0_0_12px_rgba(255,140,0,0.2)]
        ${className}
      `}
      title={`Record personnel : ${best} exécutions réussies`}
    >
      <motion.span
        animate={{ rotate: [0, -8, 8, -8, 0], scale: [1, 1.15, 1, 1.1, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2 }}
        className="text-sm"
      >🔥</motion.span>
      <span className="text-[10px] font-display font-bold text-orange-200 uppercase tracking-wider">
        {current}
      </span>
      <AnimatePresence mode="wait">
        <motion.span
          key={current}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="text-[10px] font-mono text-orange-200/80 hidden sm:inline"
        >
          exécution{current > 1 ? 's' : ''} réussie{current > 1 ? 's' : ''}
        </motion.span>
      </AnimatePresence>
    </motion.div>
  );
}
