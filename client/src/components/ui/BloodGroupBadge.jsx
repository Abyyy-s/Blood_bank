import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

const BLOOD_THEMES = {
  'A+': {
    accent: 'text-rose-400',
    selectedBg: 'bg-rose-600 text-white border-rose-500 shadow-[0_0_16px_rgba(225,29,72,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-rose-300 border-rose-500/20 hover:border-rose-500/40',
  },
  'A-': {
    accent: 'text-rose-400',
    selectedBg: 'bg-rose-700 text-white border-rose-600 shadow-[0_0_16px_rgba(190,18,60,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-rose-300 border-rose-500/20 hover:border-rose-500/40',
  },
  'B+': {
    accent: 'text-amber-400',
    selectedBg: 'bg-amber-600 text-white border-amber-500 shadow-[0_0_16px_rgba(217,119,6,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-amber-300 border-amber-500/20 hover:border-amber-500/40',
  },
  'B-': {
    accent: 'text-amber-400',
    selectedBg: 'bg-amber-700 text-white border-amber-600 shadow-[0_0_16px_rgba(180,83,9,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-amber-300 border-amber-500/20 hover:border-amber-500/40',
  },
  'AB+': {
    accent: 'text-purple-400',
    selectedBg: 'bg-purple-600 text-white border-purple-500 shadow-[0_0_16px_rgba(147,51,234,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-purple-300 border-purple-500/20 hover:border-purple-500/40',
  },
  'AB-': {
    accent: 'text-purple-400',
    selectedBg: 'bg-purple-700 text-white border-purple-600 shadow-[0_0_16px_rgba(126,34,206,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-purple-300 border-purple-500/20 hover:border-purple-500/40',
  },
  'O+': {
    accent: 'text-emerald-400',
    selectedBg: 'bg-emerald-600 text-white border-emerald-500 shadow-[0_0_16px_rgba(5,150,105,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-emerald-300 border-emerald-500/20 hover:border-emerald-500/40',
  },
  'O-': {
    accent: 'text-emerald-400',
    selectedBg: 'bg-emerald-700 text-white border-emerald-600 shadow-[0_0_16px_rgba(4,120,87,0.4)]',
    unselectedBg: 'bg-zinc-900/90 text-emerald-300 border-emerald-500/20 hover:border-emerald-500/40',
  },
};

export default function BloodGroupBadge({
  group,
  selected = false,
  selectable = false,
  onClick,
  size = 'md',
  className,
}) {
  const Component = selectable ? motion.button : motion.span;
  const theme = BLOOD_THEMES[group] || BLOOD_THEMES['O+'];

  const sizes = {
    sm: 'w-7 h-7 text-xs font-mono font-bold rounded-lg',
    md: 'w-9 h-9 text-xs sm:text-sm font-mono font-bold rounded-xl',
    lg: 'w-11 h-11 text-sm sm:text-base font-mono font-bold rounded-xl',
  };

  const interactiveProps = selectable
    ? {
        whileTap: { scale: 0.94 },
        whileHover: { y: -1 },
        transition: { type: 'spring', stiffness: 450, damping: 25 },
        onClick,
        type: 'button',
      }
    : {};

  return (
    <Component
      className={clsx(
        'relative inline-flex items-center justify-center border transition-colors select-none tabular-nums',
        sizes[size],
        selected ? theme.selectedBg : theme.unselectedBg,
        selectable && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/50',
        className
      )}
      {...interactiveProps}
    >
      {group}
    </Component>
  );
}
