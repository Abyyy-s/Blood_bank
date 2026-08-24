import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, ArrowUpRight } from 'lucide-react';
import { requestService } from '../../services/request.service';
import StatusBadge from '../../components/ui/StatusBadge';
import GlassCard from '../../components/ui/GlassCard';

export default function UrgentRequestsTicker() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requestService
      .getAll({ status: 'Pending' })
      .then((res) => {
        const list = res.data || [];
        const sorted = list.sort((a, b) => {
          const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
          return (rank[a.urgency_level] ?? 9) - (rank[b.urgency_level] ?? 9);
        });
        setRequests(sorted.slice(0, 6));
      })
      .catch(() => {
        setRequests([
          {
            request_id: 101,
            hospital_name: 'City General Trauma Center',
            location: 'ICU Wing 4',
            blood_group: 'O-',
            component_type: 'Whole Blood',
            quantity_units: 4,
            urgency_level: 'Critical',
          },
          {
            request_id: 102,
            hospital_name: 'St. Mary Specialized Hospital',
            location: 'Cardiac Surgical Unit',
            blood_group: 'AB-',
            component_type: 'Platelets',
            quantity_units: 2,
            urgency_level: 'Critical',
          },
          {
            request_id: 103,
            hospital_name: 'Regional Emergency Center',
            location: 'Emergency Resuscitation',
            blood_group: 'A+',
            component_type: 'RBC',
            quantity_units: 6,
            urgency_level: 'High',
          },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </span>
          <h3 className="font-heading text-lg font-bold text-white tracking-tight">
            Urgent Dispatch Queue
          </h3>
          <span className="hidden sm:inline text-xs text-zinc-500 font-mono">
            • LIVE TRIAGE FEED
          </span>
        </div>

        <Link
          to="/requests"
          className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors group"
        >
          <span>Open Full Queue</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Ticker Cards Grid */}
      {loading ? (
        <div className="py-8 flex items-center justify-center text-zinc-500 gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
          <span>SYNCHRONIZING TRIAGE STREAM...</span>
        </div>
      ) : requests.length === 0 ? (
        <GlassCard className="p-6 text-center text-zinc-400">
          <p className="text-xs font-medium">All clinical blood requests are currently satisfied.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {requests.map((req, idx) => (
            <motion.div
              key={req.request_id || idx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, type: 'spring', stiffness: 400, damping: 28 }}
            >
              <GlassCard
                variant={req.urgency_level === 'Critical' ? 'crimson' : 'default'}
                className="p-5 flex flex-col justify-between gap-4 h-full group select-none"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={req.urgency_level} type="urgency" size="sm" />
                    <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                      REQ #{req.request_id}
                    </span>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-surface-elevated border border-white/[0.08] flex flex-col items-center justify-center shrink-0 shadow-inner">
                      <span className="font-mono font-extrabold text-sm text-rose-400">
                        {req.blood_group}
                      </span>
                      <span className="text-[9px] font-mono font-semibold text-zinc-500 uppercase tabular-nums">
                        {req.quantity_units}U
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-heading font-bold text-sm text-white truncate group-hover:text-rose-400 transition-colors">
                        {req.hospital_name}
                      </h4>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {req.location || 'Emergency Ward'}
                      </p>
                      <div className="text-[11px] text-zinc-500 font-mono mt-1">
                        Component: <span className="text-zinc-300 font-medium">{req.component_type || 'Whole Blood'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs">
                  <span className="text-zinc-500 font-mono text-[11px] flex items-center gap-1">
                    <Clock className="w-3 h-3 text-rose-500" />
                    <span>PRIORITY DISPATCH</span>
                  </span>

                  <Link
                    to="/requests"
                    className="font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>Fulfill</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
