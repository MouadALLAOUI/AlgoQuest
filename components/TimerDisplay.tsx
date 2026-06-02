'use client';

import { motion } from 'framer-motion';
import { formatTime, type TimerState } from '@/lib/useTimer';

interface TimerDisplayProps {
  state: TimerState;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
}

export function TimerDisplay({ state, onStart, onStop, onReset }: TimerDisplayProps) {
  const { timeLeft, isRunning, isFinished, duration } = state;
  const pct = duration > 0 ? timeLeft / duration : 0;
  const isUrgent = pct < 0.2 && pct > 0;
  const isCritical = pct < 0.1 && pct > 0;

  return (
    <div className="neon-card rounded-xl px-4 py-2.5 flex items-center gap-3">
      <div className="flex items-center gap-2">
        <motion.span
          animate={isUrgent ? { scale: [1, 1.2, 1] } : {}}
          transition={{ duration: 0.8, repeat: Infinity }}
          className={`text-lg ${isCritical ? 'text-pink-400' : isUrgent ? 'text-amber-400' : 'text-cyan-300'}`}
        >
          ⏱
        </motion.span>
        <motion.span
          animate={isUrgent ? { color: ['#ff2d78', '#ffd60a', '#ff2d78'] } : {}}
          transition={{ duration: 1.5, repeat: Infinity }}
          className={`font-mono font-bold text-lg ${
            isCritical ? 'text-pink-400' : isUrgent ? 'text-amber-300' : 'text-cyan-200'
          }`}
        >
          {formatTime(timeLeft)}
        </motion.span>
      </div>

      <div className="flex-1 h-2 rounded-full bg-black/40 overflow-hidden min-w-[60px] max-w-[120px]">
        <motion.div
          animate={{ width: `${pct * 100}%` }}
          className={`h-full rounded-full ${
            isCritical ? 'bg-pink-500' : isUrgent ? 'bg-amber-400' : 'bg-cyan-400'
          }`}
          style={{ boxShadow: isUrgent ? `0 0 12px ${isCritical ? '#ff2d78' : '#ffd60a'}` : '0 0 8px rgba(0,245,255,0.4)' }}
        />
      </div>

      {!isRunning && !isFinished && (
        <button onClick={onStart} className="text-xs font-display font-bold text-green-300 uppercase tracking-wider hover:text-green-200 transition-colors">
          ▶ Démarrer
        </button>
      )}
      {isRunning && (
        <button onClick={onStop} className="text-xs font-display font-bold text-amber-300 uppercase tracking-wider hover:text-amber-200 transition-colors">
          ⏸ Stop
        </button>
      )}
      {isFinished && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="text-xs font-display font-bold text-pink-300 uppercase tracking-wider"
        >
          ⏰ Temps écoulé !
        </motion.span>
      )}
      {(isFinished || !isRunning) && (
        <button onClick={onReset} className="text-xs font-mono text-cyan-100/40 hover:text-cyan-100 transition-colors">
          ↺
        </button>
      )}
    </div>
  );
}
