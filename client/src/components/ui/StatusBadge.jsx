import React from 'react';
import clsx from 'clsx';

const STATUS_CONFIGS = {
  Pending: {
    label: 'Pending',
    dot: 'bg-amber-400',
    pulse: true,
    bg: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  },
  Approved: {
    label: 'Approved',
    dot: 'bg-sky-400',
    pulse: false,
    bg: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
  },
  Fulfilled: {
    label: 'Fulfilled',
    dot: 'bg-emerald-400',
    pulse: false,
    bg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  },
  Rejected: {
    label: 'Rejected',
    dot: 'bg-rose-500',
    pulse: false,
    bg: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
  },
  Cancelled: {
    label: 'Cancelled',
    dot: 'bg-zinc-500',
    pulse: false,
    bg: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/25',
  },

  Critical: {
    label: 'Critical',
    dot: 'bg-rose-500',
    pulse: true,
    bg: 'bg-rose-950/50 text-rose-300 border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.15)]',
  },
  High: {
    label: 'High',
    dot: 'bg-amber-400',
    pulse: true,
    bg: 'bg-amber-950/40 text-amber-300 border-amber-500/30',
  },
  Medium: {
    label: 'Medium',
    dot: 'bg-blue-400',
    pulse: false,
    bg: 'bg-blue-950/30 text-blue-300 border-blue-500/25',
  },
  Low: {
    label: 'Low',
    dot: 'bg-emerald-400',
    pulse: false,
    bg: 'bg-emerald-950/30 text-emerald-300 border-emerald-500/25',
  },
};

export default function StatusBadge({ status, size = 'sm', className }) {
  const config = STATUS_CONFIGS[status] || {
    label: status || 'Unknown',
    dot: 'bg-zinc-400',
    pulse: false,
    bg: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px] gap-1.5 font-medium rounded-md',
    md: 'px-2.5 py-1 text-xs gap-2 font-semibold rounded-lg',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center border tracking-tight select-none font-mono',
        config.bg,
        sizes[size],
        className
      )}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0">
        {config.pulse && (
          <span
            className={clsx(
              'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
              config.dot
            )}
          />
        )}
        <span className={clsx('relative inline-flex rounded-full h-1.5 w-1.5', config.dot)} />
      </span>
      <span>{config.label}</span>
    </span>
  );
}
