'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelSelector } from '@/components/LevelSelector';
import { LevelExecution } from '@/components/LevelExecution';
import { CustomCodeMode } from '@/components/CustomCodeMode';
import { algorithms, type Algorithm } from '@/lib/algorithms';
import { useI18n } from '@/lib/i18n';
import { XPBar } from '@/components/atoms/XPBar';
import { NeonButton } from '@/components/atoms/NeonButton';
import { useTheme } from '@/lib/themeProvider';
import { ParticleField } from '@/components/ParticleField';
import { NamePrompt } from '@/components/NamePrompt';

type Mode = 'levels' | 'custom';

export default function Page() {
  const { t, lang, setLang } = useI18n();
  const [mode, setMode] = useState<Mode>('levels');
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [generatedAlgorithm, setGeneratedAlgorithm] = useState<Algorithm | null>(null);
  const { theme, setTheme } = useTheme();
  const [xp, setXp] = useState({ current: 240, max: 500, level: 4 });
  const [nameDone, setNameDone] = useState(false);
  useEffect(() => {
    setNameDone(!!localStorage.getItem('algos-student-name'));
  }, []);
  const [unlockedLevels] = useState<Set<string>>(
    new Set(['level1', 'level2', 'level3', 'level4', 'level5', 'level6'])
  );

  const handleSelectLevel = (levelId: string) => {
    setSelectedLevel(levelId);
    setGeneratedAlgorithm(null);
    setXp(prev => ({ ...prev, current: Math.min(prev.max, prev.current + 50) }));
  };

  const handleSelectGeneratedLevel = (title: string, pseudocode: string, inputFields: { key: string; label: string; type: 'number' }[]) => {
    const algo: Algorithm = {
      id: 'infinite',
      pseudoName: 'Generated',
      title,
      description: title,
      pseudocode,
      inputFields: inputFields.map(f => ({ name: f.key, label: f.label, type: f.type })),
    };
    setGeneratedAlgorithm(algo);
    setSelectedLevel(null);
    setXp(prev => ({ ...prev, current: Math.min(prev.max, prev.current + 50) }));
  };

  const handleBackToLevels = () => {
    setSelectedLevel(null);
    setGeneratedAlgorithm(null);
  };

  return (
      <div className="min-h-screen flex flex-col">
        {!nameDone && <NamePrompt onDone={() => setNameDone(true)} />}
        <motion.header
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 100, damping: 18 }}
        className="sticky top-0 z-30 border-b border-[#334155] bg-[#1e293b]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 sm:gap-5">
          <motion.div
            className="flex items-center gap-2"
            whileHover={{ scale: 1.04 }}
          >
            <motion.div
              animate={{
                boxShadow: [
                  '0 0 12px rgba(0,245,255,0.4)',
                  '0 0 20px rgba(0,245,255,0.7)',
                  '0 0 12px rgba(0,245,255,0.4)',
                ],
              }}
              transition={{ duration: 2.4, repeat: Infinity }}
              className="w-9 h-9 rounded-lg bg-[#2563eb] flex items-center justify-center text-white font-display font-black text-lg"
            >
              ⟨/⟩
            </motion.div>
            <div className="flex flex-col">
              <h1 className="text-lg sm:text-xl font-display font-bold text-white tracking-tight leading-none">
                AlgoQuest
              </h1>
              <span className="text-[9px] font-mono text-[#94a3b8] uppercase tracking-widest leading-none mt-0.5">
                v2.0 · arcade IDE
              </span>
            </div>
          </motion.div>

          <div className="hidden md:block flex-1 max-w-md mx-4">
            <XPBar current={xp.current} max={xp.max} level={xp.level} label="XP" />
          </div>

          <nav className="flex gap-1.5 ml-auto">
            <NavButton
              active={mode === 'levels'}
              onClick={() => { setMode('levels'); setSelectedLevel(null); }}
              icon="🎮"
            >
              {t('nav.levels')}
            </NavButton>
            <NavButton
              active={mode === 'custom'}
              onClick={() => { setMode('custom'); setSelectedLevel(null); }}
              icon="⚡"
            >
              {t('nav.custom')}
            </NavButton>
          </nav>

          <NeonButton
            variant={theme === 'dark' ? 'amber' : theme === 'light' ? 'cyan' : 'purple'}
            size="sm"
            onClick={() => {
              const next = theme === 'dark' ? 'light' : theme === 'light' ? 'colorblind' : 'dark';
              setTheme(next);
            }}
            title={
              theme === 'dark' ? 'Passer en mode clair' :
              theme === 'light' ? 'Passer en mode daltonien' :
              'Passer en mode sombre'
            }
          >
            {theme === 'dark' ? '🌙' : theme === 'light' ? '☀️' : '👁'}
          </NeonButton>

          <NeonButton
            variant="ghost"
            size="sm"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            title={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
          >
            {lang === 'fr' ? '🇬🇧 EN' : '🇫🇷 FR'}
          </NeonButton>
        </div>

        <div className="md:hidden max-w-7xl mx-auto px-4 pb-3">
          <XPBar current={xp.current} max={xp.max} level={xp.level} label="XP" />
        </div>
      </motion.header>

      <div className="flex-1 flex flex-col">
        <ParticleField />
        <AnimatePresence mode="popLayout">
          {mode === 'custom' ? (
            <motion.div
              key="custom"
              layout
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
              exit={{ opacity: 0, y: -20, scale: 0.98, transition: { duration: 0.15, ease: 'easeIn' } }}
              className="flex-1"
            >
              <CustomCodeMode onBack={() => setMode('levels')} />
            </motion.div>
          ) : selectedLevel ? (
            <motion.div
              key={selectedLevel}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
              exit={{ opacity: 0, y: -20, scale: 0.98, transition: { duration: 0.15, ease: 'easeIn' } }}
              className="flex-1"
            >
              <LevelExecution
                algorithm={algorithms[selectedLevel]}
                onBack={handleBackToLevels}
              />
            </motion.div>
          ) : generatedAlgorithm ? (
            <motion.div
              key="infinite"
              layout
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
              exit={{ opacity: 0, y: -20, scale: 0.98, transition: { duration: 0.15, ease: 'easeIn' } }}
              className="flex-1"
            >
              <LevelExecution
                algorithm={generatedAlgorithm}
                onBack={handleBackToLevels}
              />
            </motion.div>
          ) : (
            <motion.div
              key="selector"
              layout
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
              exit={{ opacity: 0, y: -20, scale: 0.98, transition: { duration: 0.15, ease: 'easeIn' } }}
              className="flex-1"
            >
              <LevelSelector
                onSelectLevel={handleSelectLevel}
                onSelectGeneratedLevel={handleSelectGeneratedLevel}
                onSelectCustomCode={() => setMode('custom')}
                unlockedLevels={unlockedLevels}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function NavButton({ active, onClick, icon, children }: {
  active: boolean; onClick: () => void; icon: string; children: React.ReactNode;
}) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 350, damping: 22 }}
      className={`
        relative px-3 sm:px-4 py-1.5 rounded-lg font-display font-bold text-xs uppercase tracking-wider
        transition-colors duration-200 flex items-center gap-1.5
        ${active
          ? 'text-white bg-[#2563eb] shadow-[0_0_16px_rgba(37,99,235,0.3)]'
          : 'text-[#94a3b8] hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20'
        }
      `}
    >
      <span className="text-sm leading-none">{icon}</span>
      <span className="hidden sm:inline">{children}</span>
    </motion.button>
  );
}
