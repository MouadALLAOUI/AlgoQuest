'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateLevel, type GeneratedLevel } from '@/lib/levelGenerator';
import { NeonButton } from './atoms/NeonButton';

interface InfiniteLevelsProps {
  onSelectLevel: (title: string, pseudocode: string, inputFields: { key: string; label: string; type: 'number' }[]) => void;
}

export function InfiniteLevels({ onSelectLevel }: InfiniteLevelsProps) {
  const [seed, setSeed] = useState(Date.now());
  const [level, setLevel] = useState<GeneratedLevel>(() => generateLevel(Date.now()));
  const [showNew, setShowNew] = useState(false);

  const generate = useCallback(() => {
    const newSeed = Date.now();
    setSeed(newSeed);
    setLevel(generateLevel(newSeed));
    setShowNew(true);
    setTimeout(() => setShowNew(false), 400);
  }, []);

  const startLevel = () => {
    onSelectLevel(level.title, level.pseudocode, level.inputFields);
  };

  const difficultyStars = (d: number) => '⭐'.repeat(d);

  const categoryColors: Record<string, string> = {
    arithmetic: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300',
    conditional: 'border-amber-400/40 bg-amber-500/10 text-amber-300',
    loop: 'border-green-400/40 bg-green-500/10 text-green-300',
    array: 'border-purple-400/40 bg-purple-500/10 text-purple-300',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="neon-card rounded-2xl p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <motion.span
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            className="text-lg"
          >♾️</motion.span>
          <h3 className="text-sm font-display font-bold text-cyan-300 uppercase tracking-widest">Niveaux Infinis</h3>
        </div>
        <NeonButton variant="cyan" size="sm" onClick={generate}>
          🎲 Nouveau défi
        </NeonButton>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={seed}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="rounded-xl border border-cyan-500/20 bg-black/30 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-lg text-cyan-100">{level.title}</h4>
            <span className={`text-[10px] font-display font-bold px-2 py-0.5 rounded-full border ${categoryColors[level.category] || categoryColors.arithmetic}`}>
              {level.category}
            </span>
          </div>
          <p className="text-sm text-cyan-100/70 font-mono leading-relaxed">{level.description}</p>
          <div className="flex items-center gap-2 text-xs text-cyan-100/50 font-mono">
            <span>{difficultyStars(level.difficulty)}</span>
            <span>·</span>
            <span>{level.inputFields.length > 0 ? `${level.inputFields.length} entrée${level.inputFields.length > 1 ? 's' : ''}` : 'Aucune entrée'}</span>
          </div>
          <NeonButton variant="green" size="md" onClick={startLevel} fullWidth>
            ▶ Relever le défi
          </NeonButton>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
