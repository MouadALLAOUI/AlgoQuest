'use client';

import { motion } from 'framer-motion';
import { useState, type KeyboardEvent } from 'react';

interface TerminalInputProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  prompt?: string;
  disabled?: boolean;
  helperText?: string;
}

export function TerminalInput({
  value, onChange, onSubmit, placeholder, prompt = '>', disabled, helperText,
}: TerminalInputProps) {
  const [focused, setFocused] = useState(false);

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !disabled) onSubmit();
  };

  return (
    <motion.div
      animate={focused ? { scale: 1.01 } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      data-tour="terminal-input"
      className={`
        relative w-full rounded-2xl border transition-colors
        ${focused
          ? 'border-cyan-400/70 bg-black/70 shadow-[0_0_24px_rgba(0,245,255,0.4),inset_0_0_16px_rgba(0,245,255,0.08)]'
          : 'border-cyan-500/20 bg-black/50 shadow-[inset_0_0_12px_rgba(0,0,0,0.6)]'
        }
      `}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <motion.span
          animate={{ opacity: focused ? [0.4, 1, 0.4] : 0.7 }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="font-mono text-cyan-400 text-lg font-bold select-none"
        >
          {prompt}
        </motion.span>
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus
          className="flex-1 bg-transparent outline-none border-none font-mono text-cyan-100 placeholder:text-cyan-100/20 text-sm"
        />
        {value && !disabled && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onSubmit}
            className="px-3 py-1 rounded-md bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-display font-bold uppercase tracking-wider hover:bg-cyan-500/30 transition-colors"
          >
            ⏎ ENVOYER
          </motion.button>
        )}
      </div>
      {helperText && (
        <div className="px-4 pb-2.5 text-[10px] font-mono text-cyan-100/40 uppercase tracking-widest">
          {helperText}
        </div>
      )}
      <motion.div
        className="absolute -top-px left-6 right-6 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
        animate={{ opacity: focused ? 1 : 0.3 }}
      />
    </motion.div>
  );
}
