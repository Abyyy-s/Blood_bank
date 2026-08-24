import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useMotionValue, animate, useReducedMotion } from 'framer-motion';
import {
  Users,
  ArrowRight,
  ShieldCheck,
  ClipboardList,
  Syringe,
  Boxes,
  Truck,
  Droplets,
  Activity
} from 'lucide-react';
import { inventoryService } from '../../services/inventory.service';
import CompatibilityMatrix from './CompatibilityMatrix';
import UrgentRequestsTicker from './UrgentRequestsTicker';
import GlassCard from '../../components/ui/GlassCard';
import AnimatedButton from '../../components/ui/AnimatedButton';

function TabularSpringCounter({ from = 0, to = 100 }) {
  const reducedMotion = useReducedMotion();
  const count = useMotionValue(from);
  const rounded = useTransform(count, (latest) => Math.round(latest).toLocaleString('en-IN'));

  useEffect(() => {
    if (reducedMotion) {
      count.set(to);
      return;
    }
    const controls = animate(count, to, {
      type: 'spring',
      stiffness: 40,
      damping: 18,
      duration: 2.2,
    });
    return controls.stop;
  }, [to, count, reducedMotion]);

  return <motion.span className="font-mono tabular-nums">{rounded}</motion.span>;
}

export default function LandingPage() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.98]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0.85]);

  const [stats, setStats] = useState({
    donors: 1420,
    donations: 4380,
    units: 865,
    pending: 3,
  });

  useEffect(() => {
    inventoryService
      .getDashboard()
      .then((res) => {
        const data = res.data;
        if (data) {
          const totalUnits = (data.stock_by_group || []).reduce(
            (sum, g) => sum + (Number(g.total_units) || 0),
            0
          );
          setStats({
            donors: data.total_donors || 1420,
            donations: data.total_donations || 4380,
            units: totalUnits || 865,
            pending: data.pending_requests || 3,
          });
        }
      })
      .catch(() => {});
  }, []);

  const workflowSteps = [
    {
      num: '01',
      icon: Users,
      title: 'Voluntary Registry',
      desc: 'Donors register with blood group compatibility, verified phone, and geographic proximity index.',
    },
    {
      num: '02',
      icon: Syringe,
      title: 'Clinical Hemoglobin Triage',
      desc: 'Rigorous pre-donation health screening and pathogen clearance before cold storage intake.',
    },
    {
      num: '03',
      icon: Boxes,
      title: 'Smart Cold-Chain Vault',
      desc: 'Continuous real-time telemetry across whole blood, RBCs, platelets, and universally safe plasma.',
    },
    {
      num: '04',
      icon: Truck,
      title: 'Sub-Minute Emergency Dispatch',
      desc: 'Rapid cross-matching and hospital allocation for acute trauma and critical surgeries.',
    },
  ];

  return (
    <div ref={containerRef} className="space-y-24 sm:space-y-36 pb-16">
      {/* ─── HERO SECTION WITH SCROLL-DEPTH ─── */}
      <motion.section
        style={{ scale: heroScale, opacity: heroOpacity }}
        className="relative pt-6 sm:pt-16 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-8">
            {/* Status Pill */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-rose-300 shadow-sm"
            >
              <span className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
              </span>
              <span>NETWORK OPERATIONS LIVE • REAL-TIME DISPATCH</span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="font-heading text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.06]"
            >
              Every Drop Counts.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-rose-500 to-red-600">
                Every Second Matters.
              </span>
            </motion.h1>

            {/* Subtext */}
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-sm sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed"
            >
              A high-precision operational interface bridging voluntary blood donors, cold-storage bank inventories, and emergency hospital triage.
            </motion.p>

            {/* Action CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-wrap items-center justify-center gap-3.5 pt-2"
            >
              <Link to="/donors">
                <AnimatedButton variant="primary" size="lg" className="font-bold px-7">
                  <span>Find Available Donors</span>
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </AnimatedButton>
              </Link>

              <Link to="/requests">
                <AnimatedButton variant="secondary" size="lg" className="font-bold px-6">
                  <ClipboardList className="w-4 h-4 mr-1.5 text-rose-400" />
                  <span>Request Blood Units</span>
                </AnimatedButton>
              </Link>
            </motion.div>
          </div>

          {/* ─── TABULAR TELEMETRY STRIP ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-16 sm:mt-20 grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <GlassCard className="p-6 bg-surface/80 border-white/[0.08] flex flex-col justify-between">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Registered Donors</span>
                <Users className="w-4 h-4 text-rose-400" />
              </div>
              <div className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                <TabularSpringCounter to={stats.donors} />
              </div>
              <p className="text-[11px] font-mono text-zinc-500 mt-1">Verified voluntary records</p>
            </GlassCard>

            <GlassCard className="p-6 bg-surface/80 border-white/[0.08] flex flex-col justify-between">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Donations Recorded</span>
                <Droplets className="w-4 h-4 text-rose-400" />
              </div>
              <div className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                <TabularSpringCounter to={stats.donations} />
              </div>
              <p className="text-[11px] font-mono text-zinc-500 mt-1">Collection events cleared</p>
            </GlassCard>

            <GlassCard className="p-6 bg-surface/80 border-white/[0.08] flex flex-col justify-between">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Units in Vault</span>
                <Boxes className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="font-heading font-extrabold text-2xl sm:text-3xl text-emerald-400">
                <TabularSpringCounter to={stats.units} />
              </div>
              <p className="text-[11px] font-mono text-emerald-500/80 mt-1">Usable circulating pints</p>
            </GlassCard>

            <GlassCard className="p-6 bg-surface/80 border-white/[0.08] flex flex-col justify-between">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Pending Triage</span>
                <Activity className="w-4 h-4 text-amber-400" />
              </div>
              <div className="font-heading font-extrabold text-2xl sm:text-3xl text-amber-400">
                <TabularSpringCounter to={stats.pending} />
              </div>
              <p className="text-[11px] font-mono text-amber-500/80 mt-1">Awaiting clinical dispatch</p>
            </GlassCard>
          </motion.div>
        </div>
      </motion.section>

      {/* ─── URGENT DISPATCH STREAM ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <UrgentRequestsTicker />
      </section>

      {/* ─── BLOOD COMPATIBILITY MATRIX ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-950/40 border border-rose-800/40 text-xs font-mono font-bold text-rose-400 uppercase tracking-wider">
            <span>INTERACTIVE TRANSFUSION ENGINE</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Blood Compatibility Matrix
          </h2>
          <p className="text-zinc-400 text-sm leading-relaxed max-w-xl mx-auto">
            Simulate safe transfusion trajectories across all 8 blood groups based on red cell antigen and serum antibody dynamics.
          </p>
        </div>

        <CompatibilityMatrix />
      </section>

      {/* ─── 4-STEP OPERATIONAL LIFELINE ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            The Safe Lifeline Pipeline
          </h2>
          <p className="text-zinc-400 text-sm leading-relaxed">
            Every blood unit passes through strict clinical checks, cold-storage integrity, and precision dispatch protocols.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <GlassCard
                key={step.num}
                className="p-6 bg-surface/85 border-white/[0.08] flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-2xl text-rose-500/40">
                      {step.num}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-white/[0.08] flex items-center justify-center text-rose-400">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="font-heading font-bold text-base text-white tracking-tight">
                    {step.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/[0.07] flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Clinical Standard Verified</span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* ─── CALL TO ACTION BANNER ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl p-8 sm:p-12 overflow-hidden bg-surface-elevated/90 border border-white/[0.1] shadow-2xl backdrop-blur-2xl">
          <div className="relative z-10 max-w-2xl space-y-5">
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Ready to help save a life today?
            </h2>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Join thousands of voluntary donors or connect your medical institution to the Life Link real-time emergency dispatch network.
            </p>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link to="/donors">
                <AnimatedButton variant="primary" size="lg" className="font-bold px-7">
                  <span>Register as Voluntary Donor</span>
                </AnimatedButton>
              </Link>
              <Link to="/requests">
                <AnimatedButton variant="secondary" size="lg" className="font-bold px-6">
                  <span>Submit Hospital Request</span>
                </AnimatedButton>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
