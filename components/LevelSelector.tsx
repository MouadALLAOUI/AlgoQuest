'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { algorithms, type Algorithm } from '@/lib/algorithms';
import { LevelEditor, type CustomLevel } from './LevelEditor';
import { InfiniteLevels } from './InfiniteLevels';

interface LevelSelectorProps {
  onSelectLevel: (levelId: string) => void;
  onSelectGeneratedLevel: (title: string, pseudocode: string, inputFields: { key: string; label: string; type: 'number' }[]) => void;
  onSelectCustomCode: () => void;
  unlockedLevels: Set<string>;
  onCreateLevel?: (level: Algorithm) => void;
}

const LEVEL_META: Record<string, { icon: string; color: 'cyan' | 'pink' | 'green' | 'purple' | 'amber' | 'orange'; difficulty: string; xp: number }> = {
  level1: { icon: '🧮', color: 'cyan',   difficulty: '★☆☆☆☆', xp: 50 },
  level2: { icon: '🎯', color: 'green',  difficulty: '★★☆☆☆', xp: 75 },
  level3: { icon: '🔁', color: 'amber',  difficulty: '★★★☆☆', xp: 100 },
  level4: { icon: '🧬', color: 'purple', difficulty: '★★★☆☆', xp: 125 },
  level5: { icon: '📊', color: 'pink',   difficulty: '★★★★☆', xp: 150 },
  level6: { icon: '🏆', color: 'orange', difficulty: '★★★★★', xp: 200 },
};

const COLOR_MAP = {
  cyan:   { ring: 'border-cyan-400/50',   text: 'text-cyan-300',   glow: 'rgba(0,245,255,0.5)',     hover: 'group-hover:shadow-[0_0_30px_rgba(0,245,255,0.5)]' },
  green:  { ring: 'border-green-400/50',  text: 'text-green-300',  glow: 'rgba(57,255,20,0.5)',     hover: 'group-hover:shadow-[0_0_30px_rgba(57,255,20,0.5)]' },
  amber:  { ring: 'border-amber-400/50',  text: 'text-amber-300',  glow: 'rgba(255,214,10,0.5)',    hover: 'group-hover:shadow-[0_0_30px_rgba(255,214,10,0.5)]' },
  purple: { ring: 'border-purple-400/50', text: 'text-purple-300', glow: 'rgba(177,74,237,0.5)',    hover: 'group-hover:shadow-[0_0_30px_rgba(177,74,237,0.5)]' },
  pink:   { ring: 'border-pink-400/50',   text: 'text-pink-300',   glow: 'rgba(255,45,120,0.5)',    hover: 'group-hover:shadow-[0_0_30px_rgba(255,45,120,0.5)]' },
  orange: { ring: 'border-orange-400/50', text: 'text-orange-300', glow: 'rgba(255,140,0,0.5)',     hover: 'group-hover:shadow-[0_0_30px_rgba(255,140,0,0.5)]' },
};

export function LevelSelector({ onSelectLevel, onSelectGeneratedLevel, onSelectCustomCode, unlockedLevels, onCreateLevel }: LevelSelectorProps) {
  const [showInfinite, setShowInfinite] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [customLevels, setCustomLevels] = useState<Algorithm[]>([]);
  const levelOrder = ['level1', 'level2', 'level3', 'level4', 'level5', 'level6'];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: 0.15 },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, x: -40, scale: 0.9 },
    show: { opacity: 1, x: 0, scale: 1, transition: { type: 'spring' as const, stiffness: 100, damping: 14 } },
  };

  return (
    <div className="min-h-screen p-4 sm:p-8 flex flex-col items-center justify-center">
      <div className="max-w-4xl w-full">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1, rotate: [0, -3, 3, 0] }}
            transition={{ scale: { type: 'spring', stiffness: 200, damping: 12 }, rotate: { delay: 0.5, duration: 0.6 } }}
            className="inline-block mb-3 px-4 py-1 rounded-full border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 text-xs font-display font-bold uppercase tracking-widest"
          >
            🎮 CHOISIS TA MISSION
          </motion.div>
          <h1 className="text-4xl sm:text-6xl font-display font-black tracking-tight mb-3">
            <span className="neon-text-cyan">Algo</span>
            <span className="text-foreground">Quest</span>
          </h1>
          <p className="text-cyan-100/60 text-sm sm:text-base max-w-xl mx-auto font-mono">
            Exécute des algorithmes pas à pas, visualise la mémoire, et deviens un maître du code.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {levelOrder.map((levelId, idx) => {
            const algorithm = algorithms[levelId];
            const isUnlocked = unlockedLevels.has(levelId);
            const meta = LEVEL_META[levelId];
            const c = COLOR_MAP[meta.color];

            return (
              <motion.button
                key={levelId}
                variants={cardVariants}
                onClick={() => onSelectLevel(levelId)}
                disabled={!isUnlocked}
                whileHover={isUnlocked ? { y: -6, scale: 1.02 } : {}}
                whileTap={isUnlocked ? { scale: 0.98 } : {}}
                transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                className={`
                  group relative overflow-hidden rounded-2xl border-2 ${c.ring}
                  bg-gradient-to-br from-card/90 to-card/60 backdrop-blur-sm
                  p-5 text-left transition-shadow duration-300
                  ${isUnlocked
                    ? `cursor-pointer ${c.hover}`
                    : 'opacity-30 cursor-not-allowed grayscale'
                  }
                `}
              >
                <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-20 blur-2xl group-hover:opacity-40 transition-opacity"
                  style={{ background: c.glow }} />

                <div className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-3xl">{meta.icon}</span>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-[9px] font-mono ${c.text} font-bold uppercase tracking-widest`}>
                        LVL {idx + 1}
                      </span>
                      <span className="text-[10px] text-amber-300/80 font-mono">{meta.difficulty}</span>
                    </div>
                  </div>
                  <h3 className="text-lg font-display font-bold text-foreground mb-1.5 leading-tight">
                    {algorithm.title}
                  </h3>
                  <p className="text-xs text-cyan-100/50 font-mono line-clamp-2 mb-3 min-h-[2.4em]">
                    {algorithm.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-display font-bold ${c.text} uppercase tracking-widest`}>
                      +{meta.xp} XP
                    </span>
                    {isUnlocked && (
                      <motion.span
                        animate={{ x: [0, 4, 0] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                        className={`text-lg ${c.text}`}
                      >
                        →
                      </motion.span>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}

          {customLevels.map((level, idx) => (
            <motion.button
              key={`custom-${idx}`}
              variants={cardVariants}
              onClick={() => onSelectLevel(level.id)}
              whileHover={{ y: -6, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              className="group relative overflow-hidden rounded-2xl border-2 border-green-400/50 bg-gradient-to-br from-green-500/15 via-card/80 to-emerald-600/15 backdrop-blur-sm p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(57,255,20,0.5)] transition-shadow duration-300"
            >
              <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-green-500/30 opacity-30 blur-2xl group-hover:opacity-50 transition-opacity" />
              <div className="relative">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-3xl">✏️</span>
                  <span className="text-[9px] font-mono text-green-300 font-bold uppercase tracking-widest">
                    PERSONNALISÉ
                  </span>
                </div>
                <h3 className="text-lg font-display font-bold text-green-200 mb-1.5 leading-tight">
                  {level.title}
                </h3>
                <p className="text-xs text-green-100/50 font-mono line-clamp-2 mb-3 min-h-[2.4em]">
                  {level.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-display font-bold text-green-300 uppercase tracking-widest">
                    +25 XP
                  </span>
                  <motion.span
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    className="text-lg text-green-300"
                  >
                    →
                  </motion.span>
                </div>
              </div>
            </motion.button>
          ))}

          <motion.button
            variants={cardVariants}
            onClick={() => setShowInfinite(true)}
            whileHover={{ y: -6, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="group relative overflow-hidden rounded-2xl border-2 border-cyan-400/50 bg-gradient-to-br from-cyan-500/15 via-card/80 to-blue-600/15 backdrop-blur-sm p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(0,245,255,0.5)] transition-shadow duration-300"
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-cyan-500/30 opacity-30 blur-2xl group-hover:opacity-50 transition-opacity" />
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">♾️</span>
                <span className="text-[9px] font-mono text-cyan-300 font-bold uppercase tracking-widest">
                  INFINI
                </span>
              </div>
              <h3 className="text-lg font-display font-bold text-cyan-200 mb-1.5 leading-tight">
                Niveaux Infinis
              </h3>
              <p className="text-xs text-cyan-100/50 font-mono mb-3 min-h-[2.4em]">
                Des défis générés aléatoirement, un nouveau à chaque clic.
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest">
                  ∞ XP
                </span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-lg text-cyan-300"
                >
                  →
                </motion.span>
              </div>
            </div>
          </motion.button>

          <motion.button
            variants={cardVariants}
            onClick={onSelectCustomCode}
            whileHover={{ y: -6, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="group relative overflow-hidden rounded-2xl border-2 border-pink-400/50 bg-gradient-to-br from-pink-500/15 via-card/80 to-purple-600/15 backdrop-blur-sm p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(255,45,120,0.5)] transition-shadow duration-300"
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-pink-500/30 opacity-30 blur-2xl group-hover:opacity-50 transition-opacity" />
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">⚡</span>
                <span className="text-[9px] font-mono text-pink-300 font-bold uppercase tracking-widest">
                  SAND box
                </span>
              </div>
              <h3 className="text-lg font-display font-bold text-pink-200 mb-1.5 leading-tight">
                Mode Personnalisé
              </h3>
              <p className="text-xs text-pink-100/50 font-mono mb-3 min-h-[2.4em]">
                Écris ton propre algo, le IDE le valide et l&apos;exécute.
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-bold text-pink-300 uppercase tracking-widest">
                  ∞ XP
                </span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-lg text-pink-300"
                >
                  →
                </motion.span>
              </div>
            </div>
          </motion.button>

          <motion.button
            variants={cardVariants}
            onClick={() => setShowEditor(true)}
            whileHover={{ y: -6, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="group relative overflow-hidden rounded-2xl border-2 border-green-400/50 bg-gradient-to-br from-green-500/15 via-card/80 to-emerald-600/15 backdrop-blur-sm p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(57,255,20,0.5)] transition-shadow duration-300"
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-green-500/30 opacity-30 blur-2xl group-hover:opacity-50 transition-opacity" />
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">✏️</span>
                <span className="text-[9px] font-mono text-green-300 font-bold uppercase tracking-widest">
                  ÉDITEUR
                </span>
              </div>
              <h3 className="text-lg font-display font-bold text-green-200 mb-1.5 leading-tight">
                Créer un niveau
              </h3>
              <p className="text-xs text-green-100/50 font-mono mb-3 min-h-[2.4em]">
                Pour les enseignants — crée ton propre exercice
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-bold text-green-300 uppercase tracking-widest">
                  ∞ XP
                </span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-lg text-green-300"
                >
                  →
                </motion.span>
              </div>
            </div>
          </motion.button>
        </motion.div>
      </div>

      <AnimatePresence>
        {showInfinite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setShowInfinite(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-lg mx-4"
              onClick={e => e.stopPropagation()}
            >
              <InfiniteLevels
                onSelectLevel={(title, pseudocode, inputFields) => {
                  onSelectGeneratedLevel(title, pseudocode, inputFields);
                  setShowInfinite(false);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <LevelEditor
        show={showEditor}
        onClose={() => setShowEditor(false)}
        onSave={(level) => {
          const newAlgo: Algorithm = {
            id: `custom-${Date.now()}`,
            pseudoName: level.title,
            title: level.title,
            description: level.description,
            pseudocode: level.pseudocode,
            inputFields: level.inputFields.map(f => ({ name: f.key, label: f.label, type: f.type })),
          };
          setCustomLevels(prev => [...prev, newAlgo]);
          if (onCreateLevel) {
            onCreateLevel(newAlgo);
          }
          setShowEditor(false);
        }}
      />
    </div>
  );
}
