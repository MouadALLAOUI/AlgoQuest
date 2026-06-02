'use client';

import { motion } from 'framer-motion';

export type PlaybackSpeed = 'slow' | 'normal' | 'fast';

interface SpeedSliderProps {
  value: PlaybackSpeed;
  onChange: (v: PlaybackSpeed) => void;
  disabled?: boolean;
}

const SPEEDS: { value: PlaybackSpeed; label: string; emoji: string; ms: number }[] = [
  { value: 'slow',   label: 'Lent',  emoji: '🐢', ms: 2400 },
  { value: 'normal', label: 'Normal', emoji: '🚶', ms: 1200 },
  { value: 'fast',   label: 'Rapide', emoji: '⚡', ms: 500 },
];

export function SpeedSlider({ value, onChange, disabled }: SpeedSliderProps) {
  return (
    <div className={`
      inline-flex items-center gap-1 p-1 rounded-xl border
      ${disabled ? 'opacity-40 pointer-events-none' : ''}
      bg-black/40 border-cyan-500/20
    `}>
      <span className="text-[9px] font-display font-bold text-cyan-300/60 uppercase tracking-widest px-2 select-none">
        ⚡ Vitesse
      </span>
      {SPEEDS.map(s => {
        const active = s.value === value;
        return (
          <motion.button
            key={s.value}
            onClick={() => onChange(s.value)}
            disabled={disabled}
            whileHover={!disabled ? { scale: 1.05 } : {}}
            whileTap={!disabled ? { scale: 0.95 } : {}}
            className={`
              relative px-2.5 py-1 rounded-lg font-display font-bold text-[10px] uppercase tracking-wider
              transition-colors duration-200 flex items-center gap-1
              ${active
                ? 'text-black bg-gradient-to-b from-cyan-300 to-cyan-500 shadow-[0_0_12px_rgba(0,245,255,0.5)]'
                : 'text-cyan-200/60 hover:text-cyan-100 hover:bg-cyan-500/10'
              }
            `}
            title={`${s.label} (~${s.ms}ms par étape)`}
          >
            <span className="text-sm leading-none">{s.emoji}</span>
            <span className="hidden sm:inline">{s.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function getSpeedMs(s: PlaybackSpeed): number {
  return SPEEDS.find(x => x.value === s)?.ms ?? 1200;
}
