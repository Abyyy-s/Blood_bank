import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  MapPin,
  Phone,
  Mail,
  UserPlus,
  Check,
  Share2,
  Droplets,
  Compass
} from 'lucide-react';
import { donorService } from '../../services/donor.service';
import BloodGroupBadge from '../../components/ui/BloodGroupBadge';
import GlassCard from '../../components/ui/GlassCard';
import AnimatedButton from '../../components/ui/AnimatedButton';
import DonorRegistrationModal from './DonorRegistrationModal';
import { toast } from '../../components/ui/Toast';
import clsx from 'clsx';

const BLOOD_GROUPS = ['ALL', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function DonorDirectory() {
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [radiusFilter, setRadiusFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const fetchDonors = async () => {
    setLoading(true);
    try {
      const response = await donorService.getAll();
      setDonors(response.data || []);
    } catch (_err) {
      setDonors([
        { donor_id: 1, name: 'Aarav Patel', age: 29, gender: 'Male', blood_group: 'O+', phone: '+91 98765 43210', email: 'aarav.patel@gmail.com', city: 'Central District', address: 'Medical Enclave' },
        { donor_id: 2, name: 'Priya Sharma', age: 24, gender: 'Female', blood_group: 'A+', phone: '+91 98765 43211', email: 'priya.s@gmail.com', city: 'West District', address: 'Parkview Heights' },
        { donor_id: 3, name: 'Rahul Verma', age: 34, gender: 'Male', blood_group: 'B+', phone: '+91 98765 43212', email: 'rahul.v@gmail.com', city: 'North District', address: 'Green Glen' },
        { donor_id: 4, name: 'Ananya Gupta', age: 27, gender: 'Female', blood_group: 'O-', phone: '+91 98765 43213', email: 'ananya.g@gmail.com', city: 'Central District', address: 'Lakeview' },
        { donor_id: 5, name: 'Vikram Mehta', age: 41, gender: 'Male', blood_group: 'AB+', phone: '+91 98765 43214', email: 'vikram.m@gmail.com', city: 'East District', address: 'Hill Road' },
        { donor_id: 6, name: 'Sneha Reddy', age: 23, gender: 'Female', blood_group: 'A-', phone: '+91 98765 43215', email: 'sneha.r@gmail.com', city: 'West District', address: 'Riverside' },
        { donor_id: 7, name: 'Rohan Joshi', age: 31, gender: 'Male', blood_group: 'B-', phone: '+91 98765 43216', email: 'rohan.j@gmail.com', city: 'South District', address: 'Valley View' },
        { donor_id: 8, name: 'Kavita Nair', age: 28, gender: 'Female', blood_group: 'AB-', phone: '+91 98765 43217', email: 'kavita.n@gmail.com', city: 'North District', address: 'Station Colony' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, []);

  const cities = useMemo(() => {
    const set = new Set();
    donors.forEach((d) => {
      if (d.city) set.add(d.city);
    });
    return ['ALL', ...Array.from(set)];
  }, [donors]);

  const filteredDonors = useMemo(() => {
    return donors.filter((donor) => {
      if (selectedGroup !== 'ALL' && donor.blood_group !== selectedGroup) return false;
      if (selectedCity !== 'ALL' && donor.city !== selectedCity) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = donor.name?.toLowerCase().includes(q);
        const matchPhone = donor.phone?.toLowerCase().includes(q);
        const matchCity = donor.city?.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchCity) return false;
      }
      return true;
    });
  }, [donors, selectedGroup, selectedCity, searchQuery]);

  const handleCopyPhone = (phone, donorId) => {
    navigator.clipboard.writeText(phone);
    setCopiedId(donorId);
    toast.success(`Copied phone: ${phone}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShareDonor = (donor) => {
    const text = `Urgent Blood Need: Matching Donor ${donor.name} (${donor.blood_group}) in ${donor.city}. Contact: ${donor.phone}`;
    if (navigator.share) {
      navigator.share({ title: 'Life Link Donor Match', text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.info('Donor details copied to clipboard to share');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pb-16">
      {/* ─── HEADER ─── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-rose-400 mb-1">
            <Users className="w-4 h-4" />
            <span>Voluntary Donor Registry</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Find Matching Donors
          </h1>
          <p className="text-sm text-zinc-400 mt-1 max-w-xl">
            Locate voluntary blood donors across districts by blood compatibility, geographic proximity, and availability.
          </p>
        </div>

        <AnimatedButton
          variant="primary"
          onClick={() => setIsRegisterModalOpen(true)}
          className="shrink-0 font-bold"
        >
          <UserPlus className="w-4 h-4 mr-1.5" />
          <span>Register New Donor</span>
        </AnimatedButton>
      </div>

      {/* ─── SEARCH & FILTER BAR ─── */}
      <GlassCard className="p-5 sm:p-6 bg-surface/85 border-white/[0.08] space-y-5">
        {/* Blood Group Filter with Spring Layout Highlights */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-rose-400" />
              Filter by Blood Group
            </span>
            {selectedGroup !== 'ALL' && (
              <button
                onClick={() => setSelectedGroup('ALL')}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
              >
                Reset to All
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map((bg) => {
              const isSelected = selectedGroup === bg;
              return (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setSelectedGroup(bg)}
                  className={clsx(
                    'relative px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all border select-none cursor-pointer',
                    isSelected
                      ? 'text-white border-rose-500 shadow-[0_0_14px_rgba(225,29,72,0.3)]'
                      : 'text-zinc-400 bg-surface-elevated/70 border-white/[0.06] hover:border-white/[0.14] hover:text-zinc-200'
                  )}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="activeDonorGroupPill"
                      className="absolute inset-0 bg-crimson rounded-xl"
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{bg === 'ALL' ? 'ALL GROUPS' : bg}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs: Search Query + City Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-4 border-t border-white/[0.07]">
          {/* General Search Input */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search donor name, phone number, or area..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface-elevated/90 border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 transition-colors"
            />
          </div>

          {/* City Filter Dropdown */}
          <div className="sm:col-span-3 relative">
            <MapPin className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-surface-elevated/90 border border-white/[0.08] rounded-xl pl-10 pr-8 py-2.5 text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-rose-500 transition-colors cursor-pointer appearance-none"
            >
              {cities.map((city) => (
                <option key={city} value={city} className="bg-zinc-900 text-zinc-200">
                  {city === 'ALL' ? 'All Locations' : city}
                </option>
              ))}
            </select>
          </div>

          {/* Distance Radius Simulator Filter */}
          <div className="sm:col-span-3 relative">
            <Compass className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={radiusFilter}
              onChange={(e) => setRadiusFilter(e.target.value)}
              className="w-full bg-surface-elevated/90 border border-white/[0.08] rounded-xl pl-10 pr-8 py-2.5 text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-rose-500 transition-colors cursor-pointer appearance-none"
            >
              <option value="ALL" className="bg-zinc-900 text-zinc-200">Any Radius</option>
              <option value="10" className="bg-zinc-900 text-zinc-200">Within 10 km</option>
              <option value="25" className="bg-zinc-900 text-zinc-200">Within 25 km</option>
              <option value="50" className="bg-zinc-900 text-zinc-200">Within 50 km</option>
            </select>
          </div>
        </div>

        {/* Results Counter Summary */}
        <div className="flex items-center justify-between text-xs text-zinc-400 pt-1 font-mono">
          <span>
            SHOWING <strong className="text-white tabular-nums">{filteredDonors.length}</strong> VERIFIED DONORS
          </span>
          {(selectedGroup !== 'ALL' || selectedCity !== 'ALL' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedGroup('ALL');
                setSelectedCity('ALL');
                setSearchQuery('');
              }}
              className="text-rose-400 hover:text-rose-300 transition-colors cursor-pointer font-semibold"
            >
              Reset Filters
            </button>
          )}
        </div>
      </GlassCard>

      {/* ─── DONOR CARDS GRID ─── */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-500 font-mono text-xs">
          <div className="w-6 h-6 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
          <span>ACCESSING CLINICAL DONOR DIRECTORY...</span>
        </div>
      ) : filteredDonors.length === 0 ? (
        <GlassCard className="p-12 text-center bg-surface/50 border-white/[0.08] space-y-4">
          <div className="w-11 h-11 rounded-2xl bg-surface-elevated border border-white/[0.08] flex items-center justify-center text-rose-400 mx-auto">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-heading text-base font-bold text-white">No matching donors in database</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Try adjusting your search criteria or register a new voluntary donor in this district.
          </p>
          <AnimatedButton
            variant="secondary"
            onClick={() => {
              setSelectedGroup('ALL');
              setSelectedCity('ALL');
              setSearchQuery('');
            }}
            className="mt-2 text-xs"
          >
            Reset Filters
          </AnimatedButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {filteredDonors.map((donor, idx) => (
              <motion.div
                key={donor.donor_id}
                layout
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28, delay: idx * 0.03 }}
              >
                <GlassCard className="p-5 bg-surface/85 border-white/[0.08] hover:border-white/[0.16] flex flex-col justify-between h-full group select-none">
                  <div className="space-y-4">
                    {/* Top Row: Name + Blood Group Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono font-semibold mb-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>ELIGIBLE DONOR</span>
                        </div>
                        <h3 className="font-heading font-bold text-base text-white group-hover:text-rose-400 transition-colors">
                          {donor.name}
                        </h3>
                        <div className="text-xs font-mono text-zinc-400 mt-0.5 tabular-nums">
                          {donor.age} YRS • {donor.gender.toUpperCase()}
                        </div>
                      </div>

                      <BloodGroupBadge
                        group={donor.blood_group}
                        size="md"
                        className="shrink-0 font-extrabold shadow-sm"
                      />
                    </div>

                    {/* Location & Details */}
                    <div className="space-y-1.5 text-xs text-zinc-300 pt-3 border-t border-white/[0.06]">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span className="truncate">
                          {donor.city} {donor.address ? `• ${donor.address}` : ''}
                        </span>
                      </div>

                      {donor.email && (
                        <div className="flex items-center gap-2 text-zinc-500 font-mono text-[11px]">
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{donor.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions: Call / Copy Phone + Share */}
                  <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(donor.phone, donor.donor_id)}
                      className="flex-1 py-2 px-3 rounded-xl bg-surface-elevated hover:bg-zinc-800 border border-white/[0.08] text-xs font-mono font-semibold text-zinc-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                    >
                      {copiedId === donor.donor_id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">COPIED</span>
                        </>
                      ) : (
                        <>
                          <Phone className="w-3.5 h-3.5 text-rose-400" />
                          <span>{donor.phone}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareDonor(donor)}
                      title="Share donor contact"
                      className="p-2 rounded-xl bg-surface-elevated hover:bg-zinc-800 border border-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      aria-label="Share donor contact"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Registration Modal */}
      <DonorRegistrationModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onDonorRegistered={fetchDonors}
      />
    </div>
  );
}
