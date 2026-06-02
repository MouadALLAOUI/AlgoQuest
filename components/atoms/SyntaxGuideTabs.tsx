'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, type ReactNode } from 'react';

export interface SyntaxTab {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
  preview?: ReactNode;
}

interface SyntaxGuideTabsProps {
  tabs: SyntaxTab[];
  active: string;
  onChange: (id: string) => void;
}

export function SyntaxGuideTabs({ tabs, active, onChange }: SyntaxGuideTabsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap gap-2 p-1.5 bg-black/40 rounded-xl border border-cyan-500/15 shadow-[inset_0_0_12px_rgba(0,245,255,0.04)]">
      {tabs.map(tab => {
        const isActive = tab.id === active;
        const isHovered = hoveredId === tab.id;
        return (
          <div
            key={tab.id}
            className="relative"
            onMouseEnter={() => setHoveredId(tab.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            <motion.button
              onClick={() => onChange(tab.id)}
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 350, damping: 20 }}
              className={`
                relative px-4 py-2 rounded-lg font-display font-semibold text-xs uppercase tracking-wider
                transition-colors duration-200
                ${isActive
                  ? 'text-black bg-gradient-to-b from-cyan-300 to-cyan-500 shadow-[0_0_20px_rgba(0,245,255,0.7),inset_0_-2px_0_rgba(0,0,0,0.2)]'
                  : 'text-cyan-200/60 hover:text-cyan-200 hover:bg-cyan-500/10 border border-transparent hover:border-cyan-400/30'
                }
              `}
            >
              <span className="flex items-center gap-1.5">
                {tab.icon}
                {tab.label}
                {tab.badge !== undefined && (
                  <span className={`
                    ml-1 px-1.5 py-0.5 text-[9px] rounded-full font-mono font-bold
                    ${isActive ? 'bg-black/30 text-black' : 'bg-cyan-500/20 text-cyan-300'}
                  `}>
                    {tab.badge}
                  </span>
                )}
              </span>
            </motion.button>

            <AnimatePresence>
              {isHovered && tab.preview && !isActive && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.95 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="absolute top-full left-0 mt-2 z-50 w-72 pointer-events-none"
                >
                  <div className="relative bg-black/95 border border-cyan-500/30 rounded-xl p-3 shadow-[0_0_20px_rgba(0,245,255,0.25)] backdrop-blur-sm">
                    <div className="absolute -top-1.5 left-6 w-3 h-3 bg-black/95 border-l border-t border-cyan-500/30 rotate-45" />
                    <div className="relative">
                      <div className="text-[9px] font-display font-bold text-cyan-300/70 uppercase tracking-widest mb-1.5">
                        👀 Aperçu — {tab.label}
                      </div>
                      <div className="font-mono text-[11px] text-cyan-100/80 leading-relaxed">
                        {tab.preview}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
