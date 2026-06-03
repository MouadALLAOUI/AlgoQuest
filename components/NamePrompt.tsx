'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';

const STORAGE_KEY = 'algos-student-name';

export function getName(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(STORAGE_KEY) || '';
}

export function setName(name: string) {
  localStorage.setItem(STORAGE_KEY, name);
}

interface NamePromptProps {
  onDone: () => void;
}

export function NamePrompt({ onDone }: NamePromptProps) {
  const [name, setNameState] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (getName()) {
      setSaved(true);
    }
  }, []);

  if (saved) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="neon-card rounded-2xl p-6 w-full max-w-sm mx-4 border border-cyan-400/40 bg-[#0d0d1a]"
        >
          <h2 className="text-2xl font-display font-bold text-cyan-300 text-center mb-2">
            👋 Bienvenue !
          </h2>
          <p className="text-cyan-100/70 text-center mb-6 text-sm">
            Comment t'appelles-tu ? (optionnel)
          </p>
          <input
            autoFocus
            maxLength={30}
            value={name}
            onChange={e => setNameState(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (name.trim()) setName(name.trim());
                onDone();
              }
            }}
            placeholder="Ton prénom..."
            className="w-full px-4 py-3 rounded-xl bg-black/60 border border-cyan-400/50 text-cyan-100 placeholder-cyan-700 font-mono text-lg outline-none focus:border-cyan-300 transition-all mb-4"
          />
          <NeonButton
            onClick={() => {
              if (name.trim()) setName(name.trim());
              onDone();
            }}
            className="w-full"
          >
            C'est parti ! 🚀
          </NeonButton>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
