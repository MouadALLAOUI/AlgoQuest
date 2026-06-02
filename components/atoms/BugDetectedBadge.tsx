'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface BugDetectedBadgeProps {
  count: number;
  children?: ReactNode;
}

export function BugDetectedBadge({ count, children }: BugDetectedBadgeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, y: -8 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
        x: [-3, 3, -2, 2, 0],
      }}
      transition={{
        opacity: { duration: 0.2 },
        scale: { type: 'spring', stiffness: 300, damping: 18 },
        y: { duration: 0.2 },
        x: { duration: 0.5, ease: 'easeInOut' },
      }}
      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-pink-600 via-pink-500 to-fuchsia-500 text-white font-display font-bold text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(255,45,120,0.6),inset_0_0_12px_rgba(255,255,255,0.15)] border border-pink-300/40"
      style={{ animation: 'shakeX 0.5s ease-in-out 0.2s' }}
    >
      <motion.span
        animate={{ rotate: [0, -15, 15, -10, 10, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 1.5 }}
        className="text-base leading-none"
      >
        🚨
      </motion.span>
      <span>BUG DÉTECTÉ{count > 1 ? ` ×${count}` : ''}</span>
      {children}
    </motion.div>
  );
}
