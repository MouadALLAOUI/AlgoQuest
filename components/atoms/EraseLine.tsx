'use client';

import { motion } from 'framer-motion';
import { scale } from '@/lib/animations';

interface EraseLineProps {
  active: boolean;
  className?: string;
}

export function EraseLine({ active, className = '' }: EraseLineProps) {
  return (
    <svg
      className={`absolute inset-0 pointer-events-none ${className}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ width: '100%', height: '100%' }}
    >
      <motion.line
        x1="0"
        y1="50"
        x2="100"
        y2="50"
        stroke="#ff2d78"
        strokeWidth="3"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={active ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={{ duration: scale(350) / 1000, ease: 'easeOut' }}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
