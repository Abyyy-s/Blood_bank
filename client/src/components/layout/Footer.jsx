import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, PhoneCall, CheckCircle2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-white/[0.07] bg-void text-zinc-400 overflow-hidden">
      {/* Emergency Hotline Banner */}
      <div className="border-b border-white/[0.06] bg-rose-950/20 py-3 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-rose-300 font-medium">
            <span className="flex h-1.5 w-1.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
            </span>
            <span className="font-mono font-bold uppercase tracking-wider text-rose-400">24/7 Dispatch Hotline</span>
            <span className="text-zinc-600 hidden sm:inline">•</span>
            <span className="text-zinc-300">Direct acute trauma & surgical blood coordination</span>
          </div>
          <a
            href="tel:18005433546"
            className="flex items-center gap-1.5 font-mono font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 px-3 py-1 rounded-full transition-colors tabular-nums text-xs"
          >
            <PhoneCall className="w-3 h-3" />
            <span>1-800-LIFELINK (543-3546)</span>
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="space-y-3.5 md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-crimson flex items-center justify-center text-white shadow-md shadow-rose-950">
                <Heart className="w-4 h-4 fill-white/20" />
              </div>
              <span className="font-heading font-extrabold text-base text-white tracking-tight">
                Life Link
              </span>
            </Link>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Real-time operational platform connecting voluntary donors, clinical screening labs, cold-chain storage vaults, and emergency hospital triage.
            </p>
            <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-emerald-400 bg-emerald-950/30 border border-emerald-800/40 px-2.5 py-1 rounded-lg w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>NETWORK STATUS: LIVE (99.99%)</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
              Operations & Triage
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/donors" className="hover:text-rose-400 transition-colors">
                  Donor Directory
                </Link>
              </li>
              <li>
                <Link to="/requests" className="hover:text-rose-400 transition-colors">
                  Requisition Queue
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-rose-400 transition-colors">
                  Cold-Chain Inventory
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-rose-400 transition-colors">
                  Staff & Hospital Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Universal Reference */}
          <div className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
              Universal Donors
            </h3>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-surface-elevated/80 border border-white/[0.06]">
                <div className="font-mono font-bold text-rose-400 flex items-center justify-between text-[11px]">
                  <span>O- (Universal Red Cells)</span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">All groups</span>
                </div>
                <p className="text-zinc-400 text-[11px] mt-1">
                  Transfused safely in acute trauma emergencies when patient blood type is unknown.
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-elevated/80 border border-white/[0.06]">
                <div className="font-mono font-bold text-purple-400 flex items-center justify-between text-[11px]">
                  <span>AB+ (Universal Recipient)</span>
                  <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">All groups</span>
                </div>
                <p className="text-zinc-400 text-[11px] mt-1">
                  Patients can receive red blood cells from all 8 blood groups safely.
                </p>
              </div>
            </div>
          </div>

          {/* Clinical Integrity */}
          <div className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
              Clinical Integrity
            </h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                <span>Continuous cold-chain temperature telemetry monitoring</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                <span>Pre-donation hemoglobin & serology validation</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                <span>Component separation tracking (RBC, Platelets, Plasma)</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 font-mono">
          <div>
            &copy; {new Date().getFullYear()} Life Link Operations Network.
          </div>
          <div className="flex items-center gap-4">
            <span className="hover:text-zinc-400">Clinical Protocol</span>
            <span>•</span>
            <span className="hover:text-zinc-400">Donor Privacy</span>
            <span>•</span>
            <span className="hover:text-zinc-400">Hospital SLA</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
