import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

export default function AnimatedButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  className,
  ...rest
}) {
  const baseStyles =
    'relative inline-flex items-center justify-center gap-2 rounded-xl font-medium tracking-tight transition-all select-none cursor-pointer focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed active:brightness-95';

  const sizes = {
    sm: 'px-3 py-1.5 text-xs font-semibold rounded-lg',
    md: 'px-4 py-2 text-sm font-semibold rounded-xl',
    lg: 'px-6 py-2.5 text-sm sm:text-base font-semibold rounded-xl',
  };

  const variants = {
    primary:
      'bg-crimson hover:bg-crimson-hover text-white border border-rose-500/40 shadow-[0_1px_2px_rgba(0,0,0,0.4),0_0_20px_-4px_rgba(225,29,72,0.35)] active:shadow-inner',
    secondary:
      'bg-surface-elevated hover:bg-surface-hover text-zinc-100 border border-white/[0.09] hover:border-white/[0.16] shadow-[0_1px_2px_rgba(0,0,0,0.6)]',
    ghost:
      'bg-transparent hover:bg-white/[0.05] text-zinc-400 hover:text-zinc-100 border border-transparent',
    danger:
      'bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-800/60 shadow-[0_1px_2px_rgba(0,0,0,0.5)]',
  };

  return (
    <motion.button
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      disabled={disabled || loading}
      className={clsx(baseStyles, sizes[size], variants[variant], className)}
      {...rest}
    >
      {loading && (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-current shrink-0" />
      )}
      {!loading && icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </motion.button>
  );
}
