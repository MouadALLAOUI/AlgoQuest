'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useRef, useState, type ReactNode, type MouseEvent } from 'react';

interface NeonButtonProps {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  variant?: 'cyan' | 'pink' | 'green' | 'purple' | 'amber' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  fullWidth?: boolean;
  title?: string;
  shortcut?: string;
}

const VARIANTS: Record<NonNullable<NeonButtonProps['variant']>, {
  base: string; hover: string; active: string; text: string; ring: string; glow: string;
}> = {
  cyan: {
    base: 'bg-gradient-to-b from-cyan-500/20 to-cyan-600/10 border-cyan-400/50',
    hover: 'hover:from-cyan-500/30 hover:to-cyan-600/20 hover:border-cyan-300',
    active: 'active:from-cyan-500/40',
    text: 'text-cyan-200',
    ring: 'shadow-[0_0_16px_rgba(0,245,255,0.4),inset_0_0_12px_rgba(0,245,255,0.1)]',
    glow: 'rgba(0,245,255,0.7)',
  },
  pink: {
    base: 'bg-gradient-to-b from-pink-500/20 to-pink-600/10 border-pink-400/50',
    hover: 'hover:from-pink-500/30 hover:to-pink-600/20 hover:border-pink-300',
    active: 'active:from-pink-500/40',
    text: 'text-pink-200',
    ring: 'shadow-[0_0_16px_rgba(255,45,120,0.4),inset_0_0_12px_rgba(255,45,120,0.1)]',
    glow: 'rgba(255,45,120,0.7)',
  },
  green: {
    base: 'bg-gradient-to-b from-green-500/20 to-green-600/10 border-green-400/50',
    hover: 'hover:from-green-500/30 hover:to-green-600/20 hover:border-green-300',
    active: 'active:from-green-500/40',
    text: 'text-green-300',
    ring: 'shadow-[0_0_16px_rgba(57,255,20,0.4),inset_0_0_12px_rgba(57,255,20,0.1)]',
    glow: 'rgba(57,255,20,0.7)',
  },
  purple: {
    base: 'bg-gradient-to-b from-purple-500/20 to-purple-600/10 border-purple-400/50',
    hover: 'hover:from-purple-500/30 hover:to-purple-600/20 hover:border-purple-300',
    active: 'active:from-purple-500/40',
    text: 'text-purple-200',
    ring: 'shadow-[0_0_16px_rgba(177,74,237,0.4),inset_0_0_12px_rgba(177,74,237,0.1)]',
    glow: 'rgba(177,74,237,0.7)',
  },
  amber: {
    base: 'bg-gradient-to-b from-amber-500/20 to-amber-600/10 border-amber-400/50',
    hover: 'hover:from-amber-500/30 hover:to-amber-600/20 hover:border-amber-300',
    active: 'active:from-amber-500/40',
    text: 'text-amber-200',
    ring: 'shadow-[0_0_16px_rgba(255,214,10,0.4),inset_0_0_12px_rgba(255,214,10,0.1)]',
    glow: 'rgba(255,214,10,0.7)',
  },
  ghost: {
    base: 'bg-card/40 border-border',
    hover: 'hover:border-cyan-400/40 hover:bg-card/60',
    active: 'active:bg-card/80',
    text: 'text-foreground',
    ring: '',
    glow: 'rgba(0,245,255,0.4)',
  },
  destructive: {
    base: 'bg-transparent border-pink-500/30',
    hover: 'hover:border-pink-400/70 hover:bg-pink-500/10',
    active: 'active:bg-pink-500/20',
    text: 'text-pink-300/80 hover:text-pink-200',
    ring: '',
    glow: 'rgba(255,45,120,0.5)',
  },
};

const SIZES: Record<NonNullable<NeonButtonProps['size']>, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3.5 text-base',
};

interface RippleData { x: number; y: number; size: number; id: number; }

export function NeonButton({
  children, onClick, variant = 'cyan', size = 'md', type = 'button',
  disabled, className = '', fullWidth, title, shortcut,
}: NeonButtonProps) {
  const v = VARIANTS[variant];
  const [ripples, setRipples] = useState<RippleData[]>([]);
  const idRef = useRef(0);
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const size = Math.max(rect.width, rect.height) * 2.5;
    const id = ++idRef.current;
    setRipples(prev => [...prev, { x, y, size, id }]);
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== id));
    }, 700);
    onClick?.(e);
  };

  return (
    <div
      className={`relative ${fullWidth ? 'w-full' : 'inline-flex'}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <motion.button
        type={type}
        disabled={disabled}
        onClick={handleClick}
        whileHover={disabled ? undefined : { scale: 1.03 }}
        whileTap={disabled ? undefined : { scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
        title={title}
        className={`
          relative overflow-hidden font-display font-semibold uppercase tracking-wider
          rounded-lg border backdrop-blur-sm transition-colors
          ${v.base} ${v.hover} ${v.active} ${v.text} ${v.ring}
          ${SIZES[size]}
          ${fullWidth ? 'w-full' : ''}
          ${disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
          ${className}
        `}
      >
        <span className="relative z-10 flex items-center justify-center gap-2">
          {children}
        </span>
        {ripples.map(r => (
          <motion.span
            key={r.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: r.x - r.size / 2,
              top: r.y - r.size / 2,
              width: r.size,
              height: r.size,
              background: `radial-gradient(circle, ${v.glow} 0%, transparent 70%)`,
            }}
            initial={{ scale: 0, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        ))}
      </motion.button>
      <AnimatePresence>
        {isHovered && (title || shortcut) && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-none whitespace-nowrap"
          >
            <div className="bg-[#0a0a12]/95 border border-cyan-500/40 rounded-xl px-3 py-1.5 shadow-[0_0_16px_rgba(0,245,255,0.2)] backdrop-blur-sm">
              {title && <div className="text-[11px] font-mono text-cyan-100">{title}</div>}
              {shortcut && (
                <div className="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-wider mt-0.5">
                  ⌨ {shortcut}
                </div>
              )}
            </div>
            <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-[#0a0a12]/95 border-r border-b border-cyan-500/40 rotate-45 -mt-1" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
