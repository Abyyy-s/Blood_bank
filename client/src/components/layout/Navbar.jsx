import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Menu, X, LogOut, ArrowRight, Activity, Users, ClipboardList } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { toast } from '../ui/Toast';
import clsx from 'clsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Home', path: '/', icon: Heart },
    { name: 'Find Donors', path: '/donors', icon: Users },
    { name: 'Blood Requests', path: '/requests', icon: ClipboardList },
    { name: 'Operations', path: '/dashboard', icon: Activity },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('Signed out of session');
      navigate('/');
    } catch (_err) {
      toast.error('Failed to sign out');
    }
  };

  return (
    <>
      <header
        className={clsx(
          'fixed top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 z-40 max-w-6xl mx-auto transition-all duration-300',
          scrolled ? 'shadow-[0_16px_36px_-10px_rgba(0,0,0,0.85)]' : 'shadow-lg shadow-black/40'
        )}
      >
        <div className="rounded-2xl px-4 py-2 sm:px-5 sm:py-2.5 flex items-center justify-between border border-white/[0.08] backdrop-blur-2xl bg-surface/85 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group select-none">
            <div className="w-8 h-8 rounded-xl bg-crimson flex items-center justify-center text-white shadow-[0_0_16px_rgba(225,29,72,0.4)] group-hover:scale-105 transition-transform">
              <Heart className="w-4 h-4 fill-white/20" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-extrabold text-base text-white tracking-tight leading-none group-hover:text-rose-400 transition-colors">
                Life Link
              </span>
              <span className="text-[9px] font-mono font-semibold text-rose-400/90 tracking-widest uppercase mt-0.5">
                Operations
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links with Spring Layout Pill */}
          <nav className="hidden md:flex items-center gap-1 bg-surface-elevated/80 p-1 rounded-xl border border-white/[0.06]">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={clsx(
                    'relative px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-colors flex items-center gap-1.5 select-none',
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute inset-0 rounded-lg bg-crimson shadow-[0_0_12px_rgba(225,29,72,0.3)]"
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                    />
                  )}
                  <Icon className={clsx('w-3.5 h-3.5 relative z-10', isActive ? 'text-white' : 'text-zinc-500')} />
                  <span className="relative z-10">{link.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action: Auth / User Profile */}
          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 bg-surface-elevated border border-white/[0.08] px-2.5 py-1 rounded-xl">
                  <div className="w-5 h-5 rounded-lg bg-crimson/20 border border-rose-500/30 flex items-center justify-center text-rose-400 text-[10px] font-mono font-bold">
                    {user.name ? user.name[0].toUpperCase() : 'U'}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-semibold text-zinc-200 leading-tight max-w-[100px] truncate">
                      {user.name}
                    </span>
                    <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-rose-400">
                      {user.role}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="group relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-crimson hover:bg-crimson-hover shadow-[0_0_16px_rgba(225,29,72,0.3)] transition-all active:scale-98 cursor-pointer"
              >
                <span>Portal Sign In</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-xl text-zinc-300 hover:text-white bg-surface-elevated border border-white/[0.08]"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed inset-x-3 top-16 z-30 md:hidden rounded-2xl bg-surface-elevated/95 border border-white/[0.1] p-5 shadow-2xl backdrop-blur-2xl"
          >
            <nav className="flex flex-col gap-1.5 mb-5">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={clsx(
                      'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all',
                      isActive
                        ? 'bg-crimson text-white'
                        : 'text-zinc-300 hover:bg-white/[0.06]'
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-white/[0.08]">
              {user ? (
                <div className="flex items-center justify-between bg-surface p-3 rounded-xl border border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-crimson/20 border border-rose-500/30 flex items-center justify-center text-rose-400 text-xs font-mono font-bold">
                      {user.name ? user.name[0].toUpperCase() : 'U'}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">{user.name}</div>
                      <div className="text-[10px] font-mono text-rose-400 uppercase font-bold">{user.role}</div>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white bg-crimson shadow-md"
                >
                  <span>Sign In to Workspace</span>
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
