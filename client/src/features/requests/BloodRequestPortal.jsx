import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ClipboardList,
  Plus,
  RotateCcw,
  Eye,
  Check,
  X
} from 'lucide-react';
import { requestService } from '../../services/request.service';
import StatusBadge from '../../components/ui/StatusBadge';
import BloodGroupBadge from '../../components/ui/BloodGroupBadge';
import GlassCard from '../../components/ui/GlassCard';
import AnimatedButton from '../../components/ui/AnimatedButton';
import MultiStepRequestModal from './MultiStepRequestModal';
import FulfillmentTracker from './FulfillmentTracker';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../auth/AuthContext';
import { toast } from '../../components/ui/Toast';
import clsx from 'clsx';

const BLOOD_GROUPS = ['ALL', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const STATUSES = ['ALL', 'Pending', 'Fulfilled', 'Rejected'];

export default function BloodRequestPortal() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTrackerRequest, setSelectedTrackerRequest] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (selectedGroup !== 'ALL') params.blood_group = selectedGroup;
      const response = await requestService.getAll(params);
      setRequests(response.data || []);
    } catch (_err) {
      setRequests([
        { request_id: 1, hospital_id: 1, hospital_name: 'City General Trauma Center', location: 'ICU Wing 4', blood_group: 'O-', component_type: 'Whole Blood', quantity_units: 4, urgency_level: 'Critical', status: 'Pending', request_date: '2026-08-16' },
        { request_id: 2, hospital_id: 2, hospital_name: 'St. Mary Specialized Hospital', location: 'Cardiac Surgical Unit', blood_group: 'AB-', component_type: 'Platelets', quantity_units: 2, urgency_level: 'Critical', status: 'Pending', request_date: '2026-08-16' },
        { request_id: 3, hospital_id: 3, hospital_name: 'Regional Emergency Center', location: 'Emergency Resuscitation', blood_group: 'A+', component_type: 'RBC', quantity_units: 6, urgency_level: 'High', status: 'Pending', request_date: '2026-08-15' },
        { request_id: 4, hospital_id: 1, hospital_name: 'City General Trauma Center', location: 'Orthopedic Ward', blood_group: 'B+', component_type: 'Whole Blood', quantity_units: 3, urgency_level: 'Medium', status: 'Fulfilled', request_date: '2026-08-14' },
        { request_id: 5, hospital_id: 2, hospital_name: 'St. Mary Specialized Hospital', location: 'General Ward', blood_group: 'O+', component_type: 'Plasma', quantity_units: 5, urgency_level: 'Low', status: 'Fulfilled', request_date: '2026-08-13' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStatus, selectedGroup]);

  const summary = useMemo(() => {
    const open = requests.filter((r) => r.status === 'Pending').length;
    const critical = requests.filter((r) => r.urgency_level === 'Critical' && r.status === 'Pending').length;
    const fulfilled = requests.filter((r) => r.status === 'Fulfilled').length;
    const units = requests.reduce((sum, r) => sum + (Number(r.quantity_units) || 0), 0);
    return { open, critical, fulfilled, units };
  }, [requests]);

  const handleUpdateStatus = async (requestId, newStatus) => {
    setProcessingId(requestId);
    try {
      const res = await requestService.updateStatus(requestId, newStatus);
      const data = res.data;
      if (data?.warning) {
        toast.warning(`Updated: ${data.warning}`);
      } else {
        toast.success(`Request #${requestId} updated to ${newStatus}`);
      }
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update request status');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (requestId) => {
    if (!window.confirm(`Are you sure you want to cancel Blood Request #${requestId}?`)) return;
    setProcessingId(requestId);
    try {
      await requestService.cancel(requestId);
      toast.info(`Request #${requestId} cancelled`);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not cancel request');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pb-16">
      {/* ─── HEADER ─── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-rose-400 mb-1">
            <ClipboardList className="w-4 h-4" />
            <span>Hospital Requisitions & Triage</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Blood Request Portal
          </h1>
          <p className="text-sm text-zinc-400 mt-1 max-w-xl">
            Real-time queue tracking urgent patient transfusions, component cross-matching, and hospital allocation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <AnimatedButton
            variant="secondary"
            onClick={fetchRequests}
            title="Refresh queue"
            className="p-2"
          >
            <RotateCcw className="w-4 h-4 text-zinc-400" />
          </AnimatedButton>

          <AnimatedButton
            variant="primary"
            onClick={() => setIsCreateModalOpen(true)}
            className="font-bold"
          >
            <Plus className="w-4 h-4 mr-1" />
            <span>Create Requisition</span>
          </AnimatedButton>
        </div>
      </div>

      {/* ─── METRIC STRIP ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-5 bg-surface/85 border-white/[0.08]">
          <span className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">Open Requests</span>
          <div className="font-heading font-extrabold text-2xl sm:text-3xl text-white mt-1 tabular-nums">
            {summary.open}
          </div>
          <span className="text-[11px] font-mono text-amber-400">Awaiting clinical action</span>
        </GlassCard>

        <GlassCard className="p-5 bg-surface/85 border-white/[0.08]">
          <span className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">Critical Triage</span>
          <div className="font-heading font-extrabold text-2xl sm:text-3xl text-rose-400 mt-1 tabular-nums">
            {summary.critical}
          </div>
          <span className="text-[11px] font-mono text-rose-400/80">Immediate trauma priority</span>
        </GlassCard>

        <GlassCard className="p-5 bg-surface/85 border-white/[0.08]">
          <span className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">Fulfilled Today</span>
          <div className="font-heading font-extrabold text-2xl sm:text-3xl text-emerald-400 mt-1 tabular-nums">
            {summary.fulfilled}
          </div>
          <span className="text-[11px] font-mono text-emerald-400/80">Transfusions completed</span>
        </GlassCard>

        <GlassCard className="p-5 bg-surface/85 border-white/[0.08]">
          <span className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">Units in Demand</span>
          <div className="font-heading font-extrabold text-2xl sm:text-3xl text-white mt-1 tabular-nums">
            {summary.units}
          </div>
          <span className="text-[11px] font-mono text-zinc-500">Across active visible requests</span>
        </GlassCard>
      </div>

      {/* ─── FILTER CONTROLS ─── */}
      <GlassCard className="p-4 sm:p-5 bg-surface/85 border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
        {/* Status Filter with Spring Highlight */}
        <div className="flex items-center gap-1 bg-surface-elevated p-1 rounded-xl border border-white/[0.08]">
          {STATUSES.map((status) => {
            const isSelected = selectedStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={clsx(
                  'relative px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer select-none',
                  isSelected ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeRequestStatusPill"
                    className="absolute inset-0 bg-crimson rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{status === 'ALL' ? 'All Status' : status}</span>
              </button>
            );
          })}
        </div>

        {/* Blood Group Filter */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Group:</span>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="bg-surface-elevated border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-zinc-200 focus:outline-none focus:border-rose-500 cursor-pointer"
          >
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg} className="bg-zinc-900 text-zinc-200">
                {bg === 'ALL' ? 'All Groups' : bg}
              </option>
            ))}
          </select>
        </div>
      </GlassCard>

      {/* ─── REQUEST QUEUE ─── */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-500 font-mono text-xs">
          <div className="w-6 h-6 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
          <span>ACCESSING CLINICAL REQUISITION STREAM...</span>
        </div>
      ) : requests.length === 0 ? (
        <GlassCard className="p-12 text-center bg-surface/50 border-white/[0.08] space-y-4">
          <div className="w-11 h-11 rounded-2xl bg-surface-elevated border border-white/[0.08] flex items-center justify-center text-rose-400 mx-auto">
            <ClipboardList className="w-5 h-5" />
          </div>
          <h3 className="font-heading text-base font-bold text-white">No active requests matching criteria</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Submit a new requisition for hospital emergency wards or reset your filters above.
          </p>
          <AnimatedButton variant="primary" onClick={() => setIsCreateModalOpen(true)} className="mt-2 text-xs">
            Create Blood Request
          </AnimatedButton>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => {
            const isCritical = req.urgency_level === 'Critical' && req.status === 'Pending';
            const isPending = req.status === 'Pending';
            const canManage = user?.role === 'Admin' || user?.role === 'Staff';
            const isMyHospital = user?.role === 'Hospital' && user?.hospital_id === req.hospital_id;

            return (
              <motion.div
                key={req.request_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <GlassCard
                  variant={isCritical ? 'crimson' : 'default'}
                  className={clsx(
                    'p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all select-none',
                    isCritical ? 'bg-rose-950/20 border-rose-500/40 shadow-[0_0_20px_rgba(225,29,72,0.12)]' : 'bg-surface/85 border-white/[0.08]'
                  )}
                >
                  {/* Left Identity & Hospital */}
                  <div className="flex items-start sm:items-center gap-4">
                    <BloodGroupBadge
                      group={req.blood_group}
                      size="lg"
                      className="shrink-0 font-extrabold shadow-sm"
                    />

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-rose-400 tabular-nums">
                          REQ #{req.request_id}
                        </span>
                        <span className="text-zinc-600">•</span>
                        <StatusBadge status={req.urgency_level} type="urgency" size="sm" />
                        <StatusBadge status={req.status} type="status" size="sm" />
                      </div>

                      <h3 className="font-heading font-bold text-base text-white flex items-center gap-2">
                        <span>{req.hospital_name}</span>
                        {req.location && (
                          <span className="text-xs text-zinc-400 font-normal">({req.location})</span>
                        )}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 font-mono">
                        <span>
                          Demand: <strong className="text-white tabular-nums">{req.quantity_units} Units</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Component: <strong className="text-zinc-200">{req.component_type || 'Whole Blood'}</strong>
                        </span>
                        <span>•</span>
                        <span>{req.request_date ? new Date(req.request_date).toLocaleDateString('en-IN') : 'Recent'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 self-end lg:self-center">
                    <button
                      type="button"
                      onClick={() => setSelectedTrackerRequest(req)}
                      className="px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-zinc-800 border border-white/[0.08] text-xs font-semibold text-zinc-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Timeline</span>
                    </button>

                    {/* Staff / Admin Actions */}
                    {canManage && isPending && (
                      <div className="flex items-center gap-1.5">
                        <AnimatedButton
                          variant="primary"
                          size="sm"
                          loading={processingId === req.request_id}
                          onClick={() => handleUpdateStatus(req.request_id, 'Fulfilled')}
                          className="font-bold text-xs"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          <span>Fulfill</span>
                        </AnimatedButton>

                        <AnimatedButton
                          variant="danger"
                          size="sm"
                          loading={processingId === req.request_id}
                          onClick={() => handleUpdateStatus(req.request_id, 'Rejected')}
                          className="font-bold text-xs"
                        >
                          <X className="w-3.5 h-3.5 mr-1" />
                          <span>Reject</span>
                        </AnimatedButton>
                      </div>
                    )}

                    {/* Hospital Cancel Action */}
                    {isMyHospital && isPending && (
                      <AnimatedButton
                        variant="danger"
                        size="sm"
                        loading={processingId === req.request_id}
                        onClick={() => handleCancelRequest(req.request_id)}
                        className="font-bold text-xs"
                      >
                        <span>Cancel Request</span>
                      </AnimatedButton>
                    )}
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* ─── MULTI-STEP REQUISITION MODAL ─── */}
      <MultiStepRequestModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onRequestCreated={fetchRequests}
      />

      {/* ─── FULFILLMENT TIMELINE TRACKER MODAL ─── */}
      <Modal
        isOpen={Boolean(selectedTrackerRequest)}
        onClose={() => setSelectedTrackerRequest(null)}
        title="Requisition Dispatch Lifecycle"
        subtitle="End-to-end progression from hospital requisition to patient administration."
        size="md"
      >
        <FulfillmentTracker request={selectedTrackerRequest} />
      </Modal>
    </div>
  );
}
