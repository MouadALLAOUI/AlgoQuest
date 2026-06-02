'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface CelebrationBurstProps {
  show: boolean;
  message?: string;
  onComplete?: () => void;
}

export function CelebrationBurst({ show, message = 'Aucune erreur !', onComplete }: CelebrationBurstProps) {
  return (
    <AnimatePresence onExitComplete={onComplete}>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
        >
          {[...Array(12)].map((_, i) => {
            const angle = (i / 12) * Math.PI * 2;
            const dist = 200 + Math.random() * 100;
            return (
              <motion.div
                key={i}
                initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 0 }}
                animate={{
                  x: Math.cos(angle) * dist,
                  y: Math.sin(angle) * dist,
                  scale: [0, 1.4, 1, 0.6],
                  rotate: angle * (180 / Math.PI),
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 0.8, ease: 'easeOut', times: [0, 0.2, 0.5, 1] }}
                className="absolute"
              >
                <div className="text-3xl">{['✨', '⭐', '💫', '🌟'][i % 4]}</div>
              </motion.div>
            );
          })}

          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{
              scale: [0, 1.3, 1],
              rotate: [0, 360],
            }}
            exit={{ scale: 0, rotate: 720 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative z-10"
          >
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-green-300 to-green-500 flex items-center justify-center shadow-[0_0_60px_rgba(57,255,20,0.8)]">
              <motion.svg
                viewBox="0 0 24 24"
                className="w-20 h-20 text-black"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4, delay: 0.3, ease: 'easeOut' }}
              >
                <motion.path
                  d="M5 13l4 4L19 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.4, delay: 0.3, ease: 'easeOut' }}
                />
              </motion.svg>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="absolute mt-48 px-5 py-2 rounded-full bg-green-500/20 border border-green-400/60 text-green-200 font-display font-bold text-sm uppercase tracking-widest shadow-[0_0_24px_rgba(57,255,20,0.5)]"
          >
            {message}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
