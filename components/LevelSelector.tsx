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
  cyan:   { ring: 'border-[#2563eb]',   text: 'text-[#2563eb]',   glow: 'rgba(37,99,235,0.5)',     hover: 'group-hover:shadow-[0_0_30px_rgba(37,99,235,0.2)]' },
  green:  { ring: 'border-[#059669]',  text: 'text-[#059669]',  glow: 'rgba(5,150,105,0.5)',     hover: 'group-hover:shadow-[0_0_30px_rgba(5,150,105,0.2)]' },
  amber:  { ring: 'border-[#d97706]',  text: 'text-[#d97706]',  glow: 'rgba(217,119,6,0.5)',    hover: 'group-hover:shadow-[0_0_30px_rgba(217,119,6,0.2)]' },
  purple: { ring: 'border-[#7c3aed]', text: 'text-[#7c3aed]', glow: 'rgba(124,58,237,0.5)',    hover: 'group-hover:shadow-[0_0_30px_rgba(124,58,237,0.2)]' },
  pink:   { ring: 'border-[#dc2626]',   text: 'text-[#dc2626]',   glow: 'rgba(220,38,38,0.5)',    hover: 'group-hover:shadow-[0_0_30px_rgba(220,38,38,0.2)]' },
  orange: { ring: 'border-[#ea580c]', text: 'text-[#ea580c]', glow: 'rgba(234,88,12,0.5)',     hover: 'group-hover:shadow-[0_0_30px_rgba(234,88,12,0.2)]' },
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
            className="inline-block mb-3 px-4 py-1 rounded-full border border-[#2563eb] bg-[#dbeafe] text-[#2563eb] text-xs font-display font-bold uppercase tracking-widest"
          >
            🎮 CHOISIS TA MISSION
          </motion.div>
          <h1 className="text-4xl sm:text-6xl font-display font-black tracking-tight mb-3">
            <span className="neon-text-cyan">Algo</span>
            <span className="text-foreground">Quest</span>
          </h1>
          <p className="text-[#6b7280] text-sm sm:text-base max-w-xl mx-auto font-mono">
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
                  bg-white
                  p-5 text-left transition-shadow duration-300
                  ${isUnlocked
                    ? `cursor-pointer ${c.hover}`
                    : 'opacity-30 cursor-not-allowed grayscale'
                  }
                `}
              >
                <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-10 blur-2xl group-hover:opacity-20 transition-opacity"
                  style={{ background: c.glow }} />

                <div className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-3xl">{meta.icon}</span>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-[9px] font-mono ${c.text} font-bold uppercase tracking-widest`}>
                        LVL {idx + 1}
                      </span>
                      <span className="text-[10px] text-[#9ca3af] font-mono">{meta.difficulty}</span>
                    </div>
                  </div>
                  <h3 className="text-lg font-display font-bold text-foreground mb-1.5 leading-tight">
                    {algorithm.title}
                  </h3>
                  <p className="text-xs text-[#6b7280] font-mono line-clamp-2 mb-3 min-h-[2.4em]">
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
              className="group relative overflow-hidden rounded-2xl border-2 border-[#059669] bg-[#ecfdf5] p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(5,150,105,0.2)] transition-shadow duration-300"
            >
              <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#059669] opacity-10 blur-2xl group-hover:opacity-20 transition-opacity" />
              <div className="relative">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-3xl">✏️</span>
                  <span className="text-[9px] font-mono text-[#059669] font-bold uppercase tracking-widest">
                    PERSONNALISÉ
                  </span>
                </div>
                <h3 className="text-lg font-display font-bold text-[#064e3b] mb-1.5 leading-tight">
                  {level.title}
                </h3>
                <p className="text-xs text-[#6b7280] font-mono line-clamp-2 mb-3 min-h-[2.4em]">
                  {level.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-display font-bold text-[#059669] uppercase tracking-widest">
                    +25 XP
                  </span>
                  <motion.span
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    className="text-lg text-[#059669]"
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
            className="group relative overflow-hidden rounded-2xl border-2 border-[#2563eb] bg-[#dbeafe] p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(37,99,235,0.2)] transition-shadow duration-300"
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#2563eb] opacity-10 blur-2xl group-hover:opacity-20 transition-opacity" />
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">♾️</span>
                <span className="text-[9px] font-mono text-[#2563eb] font-bold uppercase tracking-widest">
                  INFINI
                </span>
              </div>
              <h3 className="text-lg font-display font-bold text-[#1e3a8a] mb-1.5 leading-tight">
                Niveaux Infinis
              </h3>
              <p className="text-xs text-[#6b7280] font-mono mb-3 min-h-[2.4em]">
                Des défis générés aléatoirement, un nouveau à chaque clic.
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-bold text-[#2563eb] uppercase tracking-widest">
                  ∞ XP
                </span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-lg text-[#2563eb]"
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
            className="group relative overflow-hidden rounded-2xl border-2 border-[#dc2626] bg-[#fef2f2] p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(220,38,38,0.2)] transition-shadow duration-300"
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#dc2626] opacity-10 blur-2xl group-hover:opacity-20 transition-opacity" />
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">⚡</span>
                <span className="text-[9px] font-mono text-[#dc2626] font-bold uppercase tracking-widest">
                  SAND box
                </span>
              </div>
              <h3 className="text-lg font-display font-bold text-[#991b1b] mb-1.5 leading-tight">
                Mode Personnalisé
              </h3>
              <p className="text-xs text-[#6b7280] font-mono mb-3 min-h-[2.4em]">
                Écris ton propre algo, le IDE le valide et l&apos;exécute.
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-bold text-[#dc2626] uppercase tracking-widest">
                  ∞ XP
                </span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-lg text-[#dc2626]"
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
            className="group relative overflow-hidden rounded-2xl border-2 border-[#059669] bg-[#ecfdf5] p-5 text-left cursor-pointer hover:shadow-[0_0_30px_rgba(5,150,105,0.2)] transition-shadow duration-300"
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#059669] opacity-10 blur-2xl group-hover:opacity-20 transition-opacity" />
            <div className="relative">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">✏️</span>
                <span className="text-[9px] font-mono text-[#059669] font-bold uppercase tracking-widest">
                  ÉDITEUR
                </span>
              </div>
              <h3 className="text-lg font-display font-bold text-[#064e3b] mb-1.5 leading-tight">
                Créer un niveau
              </h3>
              <p className="text-xs text-[#6b7280] font-mono mb-3 min-h-[2.4em]">
                Pour les enseignants — crée ton propre exercice
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-bold text-[#059669] uppercase tracking-widest">
                  ∞ XP
                </span>
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-lg text-[#059669]"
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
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
