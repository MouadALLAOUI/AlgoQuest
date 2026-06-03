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
    base: 'bg-[#2563eb] border-[#1d4ed8]',
    hover: 'hover:bg-[#1d4ed8] hover:border-[#1e40af]',
    active: 'active:bg-[#1e3a8a]',
    text: 'text-white',
    ring: 'shadow-[0_0_16px_rgba(37,99,235,0.3)]',
    glow: 'rgba(37,99,235,0.7)',
  },
  pink: {
    base: 'bg-[#dc2626] border-[#b91c1c]',
    hover: 'hover:bg-[#b91c1c] hover:border-[#991b1b]',
    active: 'active:bg-[#991b1b]',
    text: 'text-white',
    ring: 'shadow-[0_0_16px_rgba(220,38,38,0.3)]',
    glow: 'rgba(220,38,38,0.7)',
  },
  green: {
    base: 'bg-[#059669] border-[#047857]',
    hover: 'hover:bg-[#047857] hover:border-[#065f46]',
    active: 'active:bg-[#065f46]',
    text: 'text-white',
    ring: 'shadow-[0_0_16px_rgba(5,150,105,0.3)]',
    glow: 'rgba(5,150,105,0.7)',
  },
  purple: {
    base: 'bg-[#7c3aed] border-[#6d28d9]',
    hover: 'hover:bg-[#6d28d9] hover:border-[#5b21b6]',
    active: 'active:bg-[#5b21b6]',
    text: 'text-white',
    ring: 'shadow-[0_0_16px_rgba(124,58,237,0.3)]',
    glow: 'rgba(124,58,237,0.7)',
  },
  amber: {
    base: 'bg-[#d97706] border-[#b45309]',
    hover: 'hover:bg-[#b45309] hover:border-[#92400e]',
    active: 'active:bg-[#92400e]',
    text: 'text-white',
    ring: 'shadow-[0_0_16px_rgba(217,119,6,0.3)]',
    glow: 'rgba(217,119,6,0.7)',
  },
  ghost: {
    base: 'bg-white border-[#d1d5db]',
    hover: 'hover:border-[#2563eb] hover:bg-[#f1f5f9]',
    active: 'active:bg-[#e5e7eb]',
    text: 'text-[#374151]',
    ring: '',
    glow: 'rgba(37,99,235,0.4)',
  },
  destructive: {
    base: 'bg-white border-[#dc2626]',
    hover: 'hover:border-[#dc2626] hover:bg-[#fef2f2]',
    active: 'active:bg-[#fee2e2]',
    text: 'text-[#dc2626] hover:text-[#b91c1c]',
    ring: '',
    glow: 'rgba(220,38,38,0.5)',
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
            <div className="bg-white border border-[#d1d5db] rounded-xl px-3 py-1.5 shadow-lg">
              {title && <div className="text-[11px] font-mono text-[#0f172a]">{title}</div>}
              {shortcut && (
                <div className="text-[9px] font-mono font-bold text-[#2563eb] uppercase tracking-wider mt-0.5">
                  ⌨ {shortcut}
                </div>
              )}
            </div>
            <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-white border-r border-b border-[#d1d5db] rotate-45 -mt-1" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
