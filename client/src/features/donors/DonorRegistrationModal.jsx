import React, { useState } from 'react';
import { User, Phone, Mail, MapPin, Calendar, ShieldCheck } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import FloatingInput from '../../components/ui/FloatingInput';
import BloodGroupBadge from '../../components/ui/BloodGroupBadge';
import AnimatedButton from '../../components/ui/AnimatedButton';
import { donorService } from '../../services/donor.service';
import { toast } from '../../components/ui/Toast';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function DonorRegistrationModal({ isOpen, onClose, onDonorRegistered }) {
  const [formData, setFormData] = useState({
    name: '',
    age: '26',
    gender: 'Male',
    blood_group: 'O+',
    phone: '',
    email: '',
    address: '',
    city: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.age || !formData.blood_group || !formData.phone || !formData.city) {
      setError('Please fill in all mandatory fields (Name, Age, Blood Group, Phone, City).');
      return;
    }

    setLoading(true);
    try {
      await donorService.register({
        name: formData.name.trim(),
        age: parseInt(formData.age, 10),
        gender: formData.gender,
        blood_group: formData.blood_group,
        phone: formData.phone.trim(),
        email: formData.email ? formData.email.trim() : null,
        address: formData.address ? formData.address.trim() : '',
        city: formData.city.trim(),
      });

      toast.success('🎉 Registered successfully as a voluntary donor!');
      onDonorRegistered?.();
      onClose();
      // Reset form
      setFormData({
        name: '',
        age: '26',
        gender: 'Male',
        blood_group: 'O+',
        phone: '',
        email: '',
        address: '',
        city: '',
      });
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to register donor. Please check your data.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Voluntary Donor Registration"
      subtitle="Your details will be matched against critical emergency hospital requests."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Blood Group Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
            Blood Type <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {BLOOD_GROUPS.map((bg) => (
              <BloodGroupBadge
                key={bg}
                group={bg}
                selected={formData.blood_group === bg}
                selectable={true}
                onClick={() => handleChange('blood_group', bg)}
                className="w-full py-2.5 h-auto cursor-pointer"
              />
            ))}
          </div>
        </div>

        {/* Basic Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FloatingInput
            id="donorName"
            label="Full Legal Name"
            icon={User}
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-2.5">
            <FloatingInput
              id="donorAge"
              type="number"
              label="Age (18-65)"
              icon={Calendar}
              value={formData.age}
              onChange={(e) => handleChange('age', e.target.value)}
              min="18"
              max="65"
              required
            />

            <div className="relative flex flex-col justify-center bg-surface-elevated rounded-xl border border-white/[0.08] px-3">
              <label className="text-[9px] font-mono font-bold text-zinc-400 uppercase tracking-wider block mb-0.5">
                Gender
              </label>
              <select
                value={formData.gender}
                onChange={(e) => handleChange('gender', e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm text-zinc-100 outline-none cursor-pointer"
              >
                <option value="Male" className="bg-zinc-900 text-zinc-100">Male</option>
                <option value="Female" className="bg-zinc-900 text-zinc-100">Female</option>
                <option value="Other" className="bg-zinc-900 text-zinc-100">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FloatingInput
            id="donorPhone"
            type="tel"
            label="Phone Number"
            icon={Phone}
            value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            required
          />

          <FloatingInput
            id="donorEmail"
            type="email"
            label="Email Address"
            icon={Mail}
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
          />
        </div>

        {/* Location Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FloatingInput
            id="donorCity"
            label="City / District"
            icon={MapPin}
            value={formData.city}
            onChange={(e) => handleChange('city', e.target.value)}
            required
          />

          <FloatingInput
            id="donorAddress"
            label="Address / Area"
            icon={MapPin}
            value={formData.address}
            onChange={(e) => handleChange('address', e.target.value)}
          />
        </div>

        <div className="p-3.5 rounded-xl bg-surface/60 border border-white/[0.07] text-xs text-zinc-400 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Voluntary donor privacy guaranteed. Details accessed strictly during hospital triage.</span>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-white/[0.07]">
          <AnimatedButton
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Cancel
          </AnimatedButton>
          <AnimatedButton
            type="submit"
            variant="primary"
            loading={loading}
            className="px-6 font-bold"
          >
            Confirm Registration
          </AnimatedButton>
        </div>
      </form>
    </Modal>
  );
}
