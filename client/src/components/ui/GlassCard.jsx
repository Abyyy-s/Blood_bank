import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

export default function GlassCard({
  children,
  className,
  variant = 'default',
  hover = true,
  as = 'div',
  ...rest
}) {
  const Component = motion[as] || motion.div;

  const variants = {
    default:
      'bg-surface/80 border border-white/[0.08] backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05),0_12px_32px_-8px_rgba(0,0,0,0.6)]',
    elevated:
      'bg-surface-elevated/90 border border-white/[0.1] backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_20px_48px_-12px_rgba(0,0,0,0.75)]',
    crimson:
      'bg-surface/85 border border-rose-500/30 backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_0_24px_-6px_rgba(225,29,72,0.22)]',
    subtle:
      'bg-surface/50 border border-white/[0.05] backdrop-blur-md',
  };

  const hoverAnimation = hover
    ? {
        whileHover: {
          y: -2,
          transition: { type: 'spring', stiffness: 350, damping: 28 },
        },
      }
    : {};

  return (
    <Component
      className={clsx(
        'rounded-2xl transition-colors duration-200',
        variants[variant],
        hover && 'hover:border-white/[0.14]',
        className
      )}
      {...hoverAnimation}
      {...rest}
    >
      {children}
    </Component>
  );
}
