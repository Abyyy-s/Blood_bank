import React, { useState, useEffect } from 'react';
import {
  Hospital,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Boxes,
  Zap,
  Clock
} from 'lucide-react';
import Modal from '../../components/ui/Modal';
import BloodGroupBadge from '../../components/ui/BloodGroupBadge';
import AnimatedButton from '../../components/ui/AnimatedButton';
import { hospitalService } from '../../services/hospital.service';
import { requestService } from '../../services/request.service';
import { inventoryService } from '../../services/inventory.service';
import { useAuth } from '../auth/AuthContext';
import { toast } from '../../components/ui/Toast';
import clsx from 'clsx';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = ['Whole Blood', 'RBC', 'Platelets', 'Plasma'];
const URGENCIES = [
  { level: 'Critical', desc: 'Acute trauma or severe hemorrhaging (Dispatch < 15 mins)', color: 'border-rose-500/50 bg-rose-950/30 text-rose-300' },
  { level: 'High', desc: 'Scheduled urgent surgery or critical ICU support within 2-4 hours', color: 'border-amber-500/50 bg-amber-950/30 text-amber-300' },
  { level: 'Medium', desc: 'Elective medical transfusion or ward preparation within 24 hours', color: 'border-blue-500/40 bg-blue-950/30 text-blue-300' },
  { level: 'Low', desc: 'Standard reserve replenishment or scheduled non-critical patient care', color: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300' },
];

export default function MultiStepRequestModal({ isOpen, onClose, onRequestCreated }) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stockInfo, setStockInfo] = useState(null);

  const [formData, setFormData] = useState({
    hospital_id: '',
    blood_group: 'O+',
    component_type: 'Whole Blood',
    quantity_units: 2,
    urgency_level: 'Critical',
  });

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setError('');
      hospitalService
        .getAll()
        .then((res) => {
          const list = res.data || [];
          setHospitals(list);
          if (user?.role === 'Hospital' && user?.hospital_id) {
            setFormData((prev) => ({ ...prev, hospital_id: user.hospital_id }));
          } else if (list.length > 0) {
            setFormData((prev) => ({ ...prev, hospital_id: list[0].hospital_id }));
          }
        })
        .catch(() => {
          setHospitals([
            { hospital_id: 1, hospital_name: 'City General Trauma Center', location: 'Central District' },
            { hospital_id: 2, hospital_name: 'St. Mary Specialized Hospital', location: 'West Side' },
            { hospital_id: 3, hospital_name: 'Regional Emergency Center', location: 'South District' },
          ]);
        });
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (step === 4) {
      inventoryService
        .getStock({ blood_group: formData.blood_group, component_type: formData.component_type })
        .then((res) => {
          const items = res.data || [];
          const totalAvailable = items.reduce((sum, item) => sum + (Number(item.quantity_units) || 0), 0);
          setStockInfo(totalAvailable);
        })
        .catch(() => setStockInfo(null));
    }
  }, [step, formData.blood_group, formData.component_type]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step === 1 && !formData.hospital_id) {
      setError('Please select destination hospital.');
      return;
    }
    if (step === 2 && (!formData.blood_group || formData.quantity_units < 1)) {
      setError('Please enter valid blood group and units.');
      return;
    }
    setError('');
    setStep((s) => Math.min(s + 1, 4));
  };

  const handleBack = () => {
    setError('');
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = {
        hospital_id: parseInt(formData.hospital_id, 10),
        blood_group: formData.blood_group,
        component_type: formData.component_type,
        quantity_units: parseInt(formData.quantity_units, 10),
        urgency_level: formData.urgency_level,
      };

      const res = await requestService.create(payload);
      const data = res.data;

      if (data?.warning) {
        toast.warning(`Note: ${data.warning}`);
      } else {
        toast.success('🩸 Emergency blood request submitted to dispatch queue!');
      }

      onRequestCreated?.();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to submit blood request. Please check inputs.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const selectedHospital = hospitals.find((h) => String(h.hospital_id) === String(formData.hospital_id));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Clinical Blood Requisition"
      subtitle={`Stage ${step} of 4 — ${
        step === 1
          ? 'Destination Hospital'
          : step === 2
          ? 'Blood Type & Units'
          : step === 3
          ? 'Triage Urgency Protocol'
          : 'Live Cold-Chain Cross Check'
      }`}
      size="lg"
    >
      {/* Progress Stepper Line */}
      <div className="flex items-center justify-between gap-1.5 mb-6 pb-4 border-b border-white/[0.07]">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={clsx(
              'flex-1 h-1 rounded-full transition-all duration-300',
              s <= step ? 'bg-crimson' : 'bg-surface-elevated'
            )}
          />
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* ─── STEP 1: DESTINATION HOSPITAL ─── */}
      {step === 1 && (
        <div className="space-y-4">
          <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
            Select Receiving Institution <span className="text-rose-500">*</span>
          </label>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {hospitals.map((hosp) => {
              const isSelected = String(formData.hospital_id) === String(hosp.hospital_id);
              return (
                <div
                  key={hosp.hospital_id}
                  onClick={() => handleChange('hospital_id', hosp.hospital_id)}
                  className={clsx(
                    'p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all',
                    isSelected
                      ? 'bg-rose-950/20 border-rose-500/60 shadow-[0_0_12px_rgba(225,29,72,0.15)]'
                      : 'bg-surface-elevated/70 border-white/[0.06] hover:border-white/[0.14]'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-surface border border-white/[0.08] flex items-center justify-center text-rose-400">
                      <Hospital className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-heading font-bold text-sm text-white">{hosp.hospital_name}</div>
                      <div className="text-xs text-zinc-400">{hosp.location || 'Verified Facility'}</div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="text-xs font-bold text-rose-400 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── STEP 2: BLOOD GROUP & COMPONENT ─── */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
              Required Blood Type <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {BLOOD_GROUPS.map((bg) => (
                <BloodGroupBadge
                  key={bg}
                  group={bg}
                  selected={formData.blood_group === bg}
                  selectable={true}
                  size="md"
                  onClick={() => handleChange('blood_group', bg)}
                  className="w-full py-2.5 h-auto cursor-pointer"
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
                Component Type <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COMPONENTS.map((comp) => (
                  <button
                    key={comp}
                    type="button"
                    onClick={() => handleChange('component_type', comp)}
                    className={clsx(
                      'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer text-center',
                      formData.component_type === comp
                        ? 'bg-crimson/20 border-rose-500 text-rose-200'
                        : 'bg-surface-elevated border-white/[0.06] text-zinc-400 hover:text-white'
                    )}
                  >
                    {comp}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
                Quantity in Units (Pints) <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={formData.quantity_units}
                  onChange={(e) => handleChange('quantity_units', e.target.value)}
                  className="w-full bg-surface-elevated border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white font-mono font-bold focus:outline-none focus:border-rose-500 tabular-nums"
                />
                <span className="text-xs font-mono text-zinc-400 shrink-0">Units (350ml ea.)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── STEP 3: URGENCY LEVEL ─── */}
      {step === 3 && (
        <div className="space-y-4">
          <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
            Clinical Urgency Protocol <span className="text-rose-500">*</span>
          </label>

          <div className="space-y-2.5">
            {URGENCIES.map((urg) => {
              const isSelected = formData.urgency_level === urg.level;
              return (
                <div
                  key={urg.level}
                  onClick={() => handleChange('urgency_level', urg.level)}
                  className={clsx(
                    'p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all',
                    isSelected
                      ? `${urg.color} shadow-lg`
                      : 'bg-surface-elevated/70 border-white/[0.06] hover:border-white/[0.14]'
                  )}
                >
                  <div className="mt-0.5">
                    {urg.level === 'Critical' ? (
                      <Zap className="w-4 h-4 text-rose-400 animate-pulse" />
                    ) : urg.level === 'High' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Clock className="w-4 h-4 text-blue-400" />
                    )}
                  </div>
                  <div>
                    <div className="font-heading font-bold text-sm text-white flex items-center gap-2">
                      <span>{urg.level} Priority</span>
                      {isSelected && (
                        <span className="text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded bg-white/10">ACTIVE</span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{urg.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── STEP 4: REVIEW & LIVE CROSS-MATCH ─── */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="p-5 rounded-xl bg-surface-elevated/90 border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <span className="text-[11px] font-mono font-bold uppercase text-zinc-400">Destination</span>
              <span className="font-heading font-bold text-sm text-white">
                {selectedHospital?.hospital_name || 'Hospital Selected'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-surface border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase font-bold block">Type</span>
                <span className="font-mono font-extrabold text-base text-rose-400">
                  {formData.blood_group}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase font-bold block">Component</span>
                <span className="font-heading font-semibold text-xs text-white">
                  {formData.component_type}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase font-bold block">Units</span>
                <span className="font-mono font-extrabold text-base text-white tabular-nums">
                  {formData.quantity_units}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] font-mono font-bold uppercase text-zinc-400">Urgency Triage</span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {formData.urgency_level}
              </span>
            </div>
          </div>

          {stockInfo !== null && (
            <div
              className={clsx(
                'p-3.5 rounded-xl border text-xs flex items-center justify-between font-mono',
                stockInfo >= formData.quantity_units
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-950/30 border-amber-500/40 text-amber-300'
              )}
            >
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 shrink-0" />
                <span>
                  {stockInfo >= formData.quantity_units
                    ? `Inventory OK: ${stockInfo} units available in vault.`
                    : `Low Reserve Alert: ${stockInfo} units in stock. Emergency dispatch triage enabled.`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Navigation Buttons */}
      <div className="flex items-center justify-between pt-5 border-t border-white/[0.07] mt-6">
        {step > 1 ? (
          <AnimatedButton type="button" variant="secondary" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            <span>Previous</span>
          </AnimatedButton>
        ) : (
          <AnimatedButton type="button" variant="ghost" onClick={onClose}>
            <span>Cancel</span>
          </AnimatedButton>
        )}

        {step < 4 ? (
          <AnimatedButton type="button" variant="primary" onClick={handleNext}>
            <span>Continue</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </AnimatedButton>
        ) : (
          <AnimatedButton type="button" variant="primary" loading={loading} onClick={handleSubmit}>
            <span>Transmit Request</span>
          </AnimatedButton>
        )}
      </div>
    </Modal>
  );
}
