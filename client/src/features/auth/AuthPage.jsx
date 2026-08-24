import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate, useReducedMotion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, ArrowRight, Mail, Lock, ShieldCheck, User, KeyRound } from 'lucide-react';
import { useAuth } from './AuthContext';
import GlassCard from '../../components/ui/GlassCard';
import FloatingInput from '../../components/ui/FloatingInput';
import AnimatedButton from '../../components/ui/AnimatedButton';
import { inventoryService } from '../../services/inventory.service';
import { donorService } from '../../services/donor.service';
import { toast } from '../../components/ui/Toast';
import clsx from 'clsx';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const ROLES = ['Admin', 'Staff', 'Hospital'];

function TabularCounter({ from = 0, to = 100 }) {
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
      stiffness: 45,
      damping: 18,
      duration: 2,
    });
    return controls.stop;
  }, [to, count, reducedMotion]);

  return <motion.span className="font-mono tabular-nums">{rounded}</motion.span>;
}

export default function AuthPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [authMode, setAuthMode] = useState('signin');
  const [role, setRole] = useState('Admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(() => localStorage.getItem('selectedGroup') || 'O+');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ donors: 1420, donations: 4380, units: 865 });

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regAge] = useState('28');
  const [regGender] = useState('Male');

  useEffect(() => {
    localStorage.setItem('selectedGroup', selectedGroup);
  }, [selectedGroup]);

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
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(email, password, role);
      toast.success(`Welcome back, ${role} session initialized!`);
      setTimeout(() => navigate('/dashboard'), 300);
    } catch (err) {
      const msg = err.response?.data?.error || 'Authentication failed. Please verify credentials.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterDonor = async (e) => {
    e.preventDefault();
    setError('');
    if (!regName || !regPhone || !regCity) {
      setError('Please fill in your name, phone number, and city.');
      return;
    }
    setIsSubmitting(true);
    try {
      await donorService.register({
        name: regName.trim(),
        age: parseInt(regAge, 10),
        gender: regGender,
        blood_group: selectedGroup,
        phone: regPhone.trim(),
        email: email ? email.trim() : null,
        city: regCity.trim(),
        address: '',
      });
      toast.success('🎉 Registered successfully as a voluntary donor!');
      setAuthMode('signin');
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed. Please check your data.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickFill = (demoEmail, demoPass, demoRole) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setRole(demoRole);
    setError('');
    toast.info(`Filled ${demoRole} credentials`);
  };

  return (
    <div className="min-h-screen bg-void text-zinc-100 grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden selection:bg-rose-500/20 selection:text-rose-200">
      {/* Background Subtle Specular Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(225,29,72,0.1),rgba(255,255,255,0))]" />

      {/* ─── LEFT INTERACTIVE HERO CANVAS (7 cols) ─── */}
      <div className="lg:col-span-7 relative flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-r border-white/[0.06] z-10">
        <div className="space-y-12 max-w-2xl">
          {/* Top Brand Mark */}
          <Link to="/" className="flex items-center gap-3 w-fit group">
            <div className="w-10 h-10 rounded-xl bg-crimson flex items-center justify-center text-white shadow-[0_0_24px_rgba(225,29,72,0.4)] group-hover:scale-105 transition-transform">
              <Heart className="w-5 h-5 fill-white/20" />
            </div>
            <div>
              <span className="font-heading font-extrabold text-xl text-white tracking-tight leading-none block">
                Life Link
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-400/90 mt-0.5 block">
                Operations Platform
              </span>
            </div>
          </Link>

          {/* Architectural Headline */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-rose-300">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              <span>LIVE DISPATCH NETWORK</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
              Every unit has a{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-rose-500 to-red-600">
                route to life.
              </span>
            </h1>

            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed max-w-lg">
              A high-precision operational interface for donor registries, cold-storage integrity, and emergency hospital triage.
            </p>
          </div>

          {/* Quick Credential Test Switcher */}
          <div className="p-4 rounded-2xl bg-surface/70 border border-white/[0.07] space-y-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-rose-400" />
              1-Click Demo Credentials
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => quickFill('admin@lifelink.com', 'admin123', 'Admin')}
                className="px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-zinc-800 border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                Admin (Full Access)
              </button>
              <button
                type="button"
                onClick={() => quickFill('staff@lifelink.com', 'staff123', 'Staff')}
                className="px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-zinc-800 border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                Staff (Clinical Triage)
              </button>
              <button
                type="button"
                onClick={() => quickFill('hospital@lifelink.com', 'hospital123', 'Hospital')}
                className="px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-zinc-800 border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                Hospital (Requisition)
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Telemetry Strip with Tabular Numerals */}
        <div className="mt-12 pt-8 border-t border-white/[0.08] grid grid-cols-3 gap-6 max-w-2xl">
          <div>
            <div className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
              <TabularCounter to={stats.donors} />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mt-1">
              Registered Donors
            </div>
          </div>

          <div>
            <div className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
              <TabularCounter to={stats.donations} />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mt-1">
              Donations Logged
            </div>
          </div>

          <div>
            <div className="font-heading font-extrabold text-2xl sm:text-3xl text-rose-400">
              <TabularCounter to={stats.units} />
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mt-1">
              Units in Storage
            </div>
          </div>
        </div>
      </div>

      {/* ─── RIGHT MORPHING AUTH CARD (5 cols) ─── */}
      <div className="lg:col-span-5 relative flex items-center justify-center p-6 sm:p-12 z-20">
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
          className="w-full max-w-[440px]"
        >
          <GlassCard className="p-7 sm:p-8 bg-surface/90 border-white/[0.1] backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_25px_60px_-15px_rgba(0,0,0,0.85)]">
            {/* Top Morphing Mode Switcher */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-elevated border border-white/[0.08] mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setError('');
                }}
                className={clsx(
                  'relative py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none',
                  authMode === 'signin' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                {authMode === 'signin' && (
                  <motion.div
                    layoutId="activeAuthTab"
                    className="absolute inset-0 bg-crimson rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
                <span className="relative z-10">Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setError('');
                }}
                className={clsx(
                  'relative py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none',
                  authMode === 'register' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                {authMode === 'register' && (
                  <motion.div
                    layoutId="activeAuthTab"
                    className="absolute inset-0 bg-crimson rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
                <span className="relative z-10">Join as Donor</span>
              </button>
            </div>

            {/* Header Title */}
            <div className="mb-6">
              <h2 className="font-heading font-bold text-xl text-white tracking-tight">
                {authMode === 'signin' ? 'Access Workspace' : 'Voluntary Donor Registration'}
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {authMode === 'signin'
                  ? 'Select your operational role and authenticate.'
                  : 'Register your blood group to help nearby hospital emergencies.'}
              </p>
            </div>

            {/* 8-Pill Blood Group Selector */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-400 mb-2.5">
                <span className="font-mono text-[11px] uppercase tracking-wider">Blood Type Target</span>
                <span className="text-rose-400 font-mono font-bold">{selectedGroup}</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {BLOOD_GROUPS.map((bg) => {
                  const isSelected = selectedGroup === bg;
                  return (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setSelectedGroup(bg)}
                      className={clsx(
                        'relative py-2 rounded-xl text-xs font-mono font-bold transition-all border select-none cursor-pointer',
                        isSelected
                          ? 'text-white border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.3)]'
                          : 'text-zinc-400 bg-surface-elevated/70 border-white/[0.06] hover:border-white/[0.14] hover:text-zinc-200'
                      )}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="activeBloodPill"
                          className="absolute inset-0 bg-gradient-to-tr from-rose-600 to-rose-500 rounded-xl"
                          transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                        />
                      )}
                      <span className="relative z-10">{bg}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ─── SIGN IN FORM ─── */}
            {authMode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                {/* Role Pill Switcher */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block">
                    Operational Role
                  </label>
                  <div className="grid grid-cols-3 p-1 rounded-xl bg-surface-elevated border border-white/[0.08]">
                    {ROLES.map((r) => {
                      const isSelected = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={clsx(
                            'relative py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer select-none',
                            isSelected ? 'text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          {isSelected && (
                            <motion.div
                              layoutId="activeRoleSelector"
                              className="absolute inset-0 bg-white/[0.12] rounded-lg border border-white/[0.1]"
                              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            />
                          )}
                          <span className="relative z-10">{r}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <FloatingInput
                  id="email"
                  type="email"
                  label="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={Mail}
                  required
                />

                <FloatingInput
                  id="password"
                  type="password"
                  label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={Lock}
                  required
                />

                <AnimatedButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  className="w-full mt-2 font-bold"
                >
                  <span>Authenticate Session</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </AnimatedButton>
              </form>
            ) : (
              /* ─── VOLUNTARY REGISTRATION FORM ─── */
              <form onSubmit={handleRegisterDonor} className="space-y-3.5">
                <FloatingInput
                  id="regName"
                  label="Full Name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  icon={User}
                  required
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <FloatingInput
                    id="regPhone"
                    type="tel"
                    label="Phone Number"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    required
                  />

                  <FloatingInput
                    id="regCity"
                    label="City / Area"
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    required
                  />
                </div>

                <FloatingInput
                  id="regEmail"
                  type="email"
                  label="Email (Optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={Mail}
                />

                <AnimatedButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  className="w-full mt-2 font-bold"
                >
                  <span>Join Voluntary Registry</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </AnimatedButton>
              </form>
            )}

            {/* Error banner */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="p-3 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs font-medium text-center"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Security Guarantee */}
            <div className="mt-6 pt-4 border-t border-white/[0.07] flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Encrypted Session • Verified Clinical Workspace</span>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
