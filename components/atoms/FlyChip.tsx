'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { scale } from '@/lib/animations';
import { getValueColor } from '@/lib/memoryAnimation';
import type { RuntimeValue } from '@/lib/codeExecutor';

export interface FlyChip {
  id: number;
  value: RuntimeValue;
  color?: string;
  fromRect: DOMRect;
  toRect: DOMRect;
  duration?: number;
  onArrive?: () => void;
}

interface FlyChipLayerProps {
  chips: FlyChip[];
}

export function FlyChipLayer({ chips }: FlyChipLayerProps) {
  return (
    <div className="fixed inset-0 pointer-events-none z-[80]">
      <AnimatePresence>
        {chips.map(chip => {
          const startX = chip.fromRect.left + chip.fromRect.width / 2;
          const startY = chip.fromRect.top + chip.fromRect.height / 2;
          const endX = chip.toRect.left + chip.toRect.width / 2;
          const endY = chip.toRect.top + chip.toRect.height / 2;
          const dx = endX - startX;
          const dy = endY - startY;
          const arcMidY = -Math.min(80, Math.abs(dy) * 0.3);
          const duration = chip.duration ?? scale(700);
          const color = chip.color ?? getValueColor(chip.value);
          const display = chip.value === undefined ? '—' : typeof chip.value === 'string' ? `"${chip.value}"` : Array.isArray(chip.value) ? `[${chip.value.join(', ')}]` : String(chip.value);
          return (
            <motion.div
              key={chip.id}
              initial={{ x: 0, y: 0, scale: 0.6, opacity: 0 }}
              animate={{
                x: [0, dx * 0.5, dx],
                y: [0, dy * 0.5 + arcMidY, dy],
                scale: [0.6, 1.15, 1],
                opacity: [0, 1, 1, 0.9],
                rotate: [0, -8, 4, 0],
              }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={{
                duration: duration / 1000,
                ease: 'easeInOut',
                times: [0, 0.4, 0.85, 1],
                onComplete: () => chip.onArrive?.(),
              }}
              className="absolute top-0 left-0"
              style={{ transform: `translate(${startX}px, ${startY}px)` }}
            >
              <div
                className="px-3 py-1.5 rounded-full font-mono font-bold text-base border-2 backdrop-blur-md shadow-[0_0_24px_var(--chip-glow)]"
                style={{
                  backgroundColor: `${color}30`,
                  borderColor: color,
                  color: color,
                  ['--chip-glow' as string]: `${color}80`,
                  boxShadow: `0 0 24px ${color}80`,
                }}
              >
                {display}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
