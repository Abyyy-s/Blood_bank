import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { HeartHandshake, Droplets, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import clsx from 'clsx';

const COMPATIBILITY_DATA = {
  'O-': {
    canDonateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    canReceiveFrom: ['O-'],
    title: 'Universal Red Cell Donor',
    description: 'Carries neither A, B, nor Rh antigens. Crucial for emergency trauma resuscitation when patient blood type is unknown.',
    rarity: '6.6% global population',
    tag: 'Emergency Universal',
    tagColor: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  'O+': {
    canDonateTo: ['O+', 'A+', 'B+', 'AB+'],
    canReceiveFrom: ['O+', 'O-'],
    title: 'High-Demand Positive Donor',
    description: 'The most common blood group in clinical transfusion. Crucial for routine surgeries, trauma, and cancer support.',
    rarity: '37.4% global population',
    tag: 'High Demand',
    tagColor: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  'A-': {
    canDonateTo: ['A-', 'A+', 'AB-', 'AB+'],
    canReceiveFrom: ['A-', 'O-'],
    title: 'Specialized Rh-Negative Type',
    description: 'Vital for Rh-negative patients requiring red blood cells or specialized platelet pheresis.',
    rarity: '6.3% global population',
    tag: 'Rh Negative',
    tagColor: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
  },
  'A+': {
    canDonateTo: ['A+', 'AB+'],
    canReceiveFrom: ['A+', 'A-', 'O+', 'O-'],
    title: 'Major Clinical Supply Group',
    description: 'Second most common blood group. High continuous demand for whole blood, packed RBCs, and platelets.',
    rarity: '35.7% global population',
    tag: 'Primary Supply',
    tagColor: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
  },
  'B-': {
    canDonateTo: ['B-', 'B+', 'AB-', 'AB+'],
    canReceiveFrom: ['B-', 'O-'],
    title: 'Rare Negative Group',
    description: 'Rare in general reserves. Requires dedicated voluntary donor retention for emergency readiness.',
    rarity: '1.5% global population',
    tag: 'Rare Reserve',
    tagColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  },
  'B+': {
    canDonateTo: ['B+', 'AB+'],
    canReceiveFrom: ['B+', 'B-', 'O+', 'O-'],
    title: 'Key Positive Group',
    description: 'Substantial requirement in thalassemia protocols, oncology treatments, and scheduled surgeries.',
    rarity: '8.5% global population',
    tag: 'Routine Demand',
    tagColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  },
  'AB-': {
    canDonateTo: ['AB-', 'AB+'],
    canReceiveFrom: ['AB-', 'A-', 'B-', 'O-'],
    title: 'Universal Plasma Donor',
    description: 'The rarest blood type in the world. AB plasma contains zero anti-A or anti-B antibodies, making it universally safe.',
    rarity: '0.6% global population',
    tag: 'Ultra Rare',
    tagColor: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
  },
  'AB+': {
    canDonateTo: ['AB+'],
    canReceiveFrom: ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
    title: 'Universal Red Cell Recipient',
    description: 'Patients with AB+ can receive red blood cells from any of the 8 blood types without hemolytic reaction.',
    rarity: '3.4% global population',
    tag: 'Universal Recipient',
    tagColor: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
  },
};

const ALL_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function CompatibilityMatrix() {
  const [selectedGroup, setSelectedGroup] = useState('O-');
  const [mode, setMode] = useState('canDonateTo');

  const currentData = COMPATIBILITY_DATA[selectedGroup];
  const activeRuleList = currentData[mode];

  return (
    <div className="w-full space-y-8">
      {/* ─── INTERACTIVE SELECTOR + PERSPECTIVE BAR ─── */}
      <GlassCard className="p-6 sm:p-8 bg-surface/85 border-white/[0.08] backdrop-blur-2xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-white/[0.07]">
          {/* 8-Pill Selector Grid */}
          <div className="space-y-2 w-full lg:w-auto">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
              Step 1: Choose Blood Type
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_GROUPS.map((group) => {
                const isSelected = selectedGroup === group;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setSelectedGroup(group)}
                    className={clsx(
                      'relative px-4 py-2 rounded-xl text-xs sm:text-sm font-mono font-extrabold transition-all border select-none cursor-pointer',
                      isSelected
                        ? 'text-white border-rose-500 shadow-[0_0_18px_rgba(225,29,72,0.35)]'
                        : 'text-zinc-400 bg-surface-elevated/80 border-white/[0.06] hover:border-white/[0.15] hover:text-zinc-200'
                    )}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="activeMatrixPill"
                        className="absolute inset-0 bg-crimson rounded-xl"
                        transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                      />
                    )}
                    <span className="relative z-10">{group}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Perspective Mode Switcher */}
          <div className="space-y-2 w-full lg:w-auto">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
              Step 2: Directional Mode
            </span>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-elevated border border-white/[0.08] w-full sm:w-72">
              <button
                type="button"
                onClick={() => setMode('canDonateTo')}
                className={clsx(
                  'relative py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none flex items-center justify-center gap-1.5',
                  mode === 'canDonateTo' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                {mode === 'canDonateTo' && (
                  <motion.div
                    layoutId="matrixPerspective"
                    className="absolute inset-0 bg-crimson rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
                <HeartHandshake className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Can Donate To</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('canReceiveFrom')}
                className={clsx(
                  'relative py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none flex items-center justify-center gap-1.5',
                  mode === 'canReceiveFrom' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                {mode === 'canReceiveFrom' && (
                  <motion.div
                    layoutId="matrixPerspective"
                    className="absolute inset-0 bg-crimson rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
                <Droplets className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Can Receive From</span>
              </button>
            </div>
          </div>
        </div>

        {/* ─── DYNAMIC RESULT MATRIX ─── */}
        <div className="pt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-heading font-extrabold text-2xl text-white">
                  {selectedGroup}
                </span>
                <span className={clsx('text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border', currentData.tagColor)}>
                  {currentData.tag}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                {mode === 'canDonateTo'
                  ? `Patients with the following blood types can safely receive ${selectedGroup} red blood cells:`
                  : `A patient with ${selectedGroup} can safely receive red blood cells from:`}
              </p>
            </div>

            <div className="font-mono text-xs font-bold text-rose-400 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 w-fit shrink-0">
              <span className="tabular-nums">{activeRuleList.length}</span> / 8 Matched Paths
            </div>
          </div>

          {/* 8-Group Match Grid with Micro-Springs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {ALL_GROUPS.map((group) => {
              const isMatch = activeRuleList.includes(group);
              return (
                <motion.div
                  key={group}
                  layout
                  whileHover={{ y: -2 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  className={clsx(
                    'p-4 rounded-xl border flex flex-col items-center justify-center gap-2 select-none transition-all',
                    isMatch
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200 shadow-[0_0_20px_-5px_rgba(16,185,129,0.2)]'
                      : 'bg-surface-elevated/40 border-white/[0.04] text-zinc-600 opacity-40'
                  )}
                >
                  <span className="font-mono font-extrabold text-base sm:text-lg">
                    {group}
                  </span>

                  {isMatch ? (
                    <div className="flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>MATCH</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-[10px] font-mono font-semibold text-zinc-600">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>INCOMPAT</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Clinical Insight & Population Stats Banner */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">
            <div className="md:col-span-8 p-4 rounded-xl bg-surface-elevated/80 border border-white/[0.08] text-xs text-zinc-300 flex items-start gap-3 leading-relaxed">
              <Sparkles className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block font-heading font-semibold mb-0.5">
                  {currentData.title}
                </strong>
                {currentData.description}
              </div>
            </div>

            <div className="md:col-span-4 p-4 rounded-xl bg-surface-elevated/80 border border-white/[0.08] text-xs flex flex-col justify-center">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                Global Distribution
              </span>
              <span className="font-heading font-extrabold text-lg text-white font-mono tabular-nums mt-0.5">
                {currentData.rarity}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
