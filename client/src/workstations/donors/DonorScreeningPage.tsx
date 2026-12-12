import { Pagination } from "@/components/ui/Pagination";
import React, { useState, useEffect, useCallback } from "react";
import { inventoryApi, donorsApi, Donor, DonorEligibility, DonorScreening } from "@/api/clinicalApi";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { StatusPill } from "@/components/ui/StatusPill";
import { Dialog } from "@/components/ui/Dialog";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { notify } from "@/notifications/toast";
import {
  Search,
  UserPlus,
  Activity,
  HeartPulse,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

export function DonorScreeningPage() {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [donors, setDonors] = useState<Donor[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [bloodGroupFilter, setBloodGroupFilter] = useState("");
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);
  const [screenings, setScreenings] = useState<DonorScreening[]>([]);
  const [eligibility, setEligibility] = useState<DonorEligibility | null>(null);
  const [isEligibilityLoading, setIsEligibilityLoading] = useState(false);

  const [collecting, setCollecting] = useState(false);
  const activeDonor = React.useRef<number | null>(null);

  async function recordDonation() {
    if (!selectedDonor || collecting || !screenings[0]) return;
    const donor = selectedDonor;
    setCollecting(true);
    try {
      const result = await inventoryApi.intakeDonation({
        donor_id: donor.id,
        screening_id: screenings[0].id,
      });
      notify.success(`Donation #${result.donation.donation_id} is ready for lab review`);
      if (activeDonor.current === donor.id) await handleSelectDonor(donor);
      await fetchDonors();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not record donation");
    } finally {
      setCollecting(false);
    }
  }

  // Modals
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isScreeningOpen, setIsScreeningOpen] = useState(false);

  // New Donor Form State
  const [newDonor, setNewDonor] = useState({
    name: "",
    age: 25,
    gender: "Male",
    blood_group: "O+",
    phone: "",
    email: "",
    city: "Metropolis",
    donor_type: "Voluntary",
  });

  // Screening Form State
  const [newScreening, setNewScreening] = useState({
    hemoglobin_level: 14.2,
    screening_date: new Date().toISOString().split("T")[0]!,
    bp: "120/80",
    weight: 70,
    pulse: 72,
    temperature_celsius: 36.8,
    disease_detected: "None",
  });

  const fetchDonors = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await donorsApi.list({
        search: searchQuery || undefined,
        blood_group: bloodGroupFilter || undefined,
        page,
        page_size: 20,
      });
      setPages(res.total_pages);
      setDonors(res.items);
      setTotalCount(res.total);
    } catch (err) {
      notify.error("Failed to fetch registered donors", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, bloodGroupFilter, page]);

  useEffect(() => {
    fetchDonors();
  }, [fetchDonors]);

  // Load details & eligibility when donor is selected
  const handleSelectDonor = async (donor: Donor) => {
    activeDonor.current = donor.id;
    setEligibility(null);
    setScreenings([]);
    setSelectedDonor(donor);
    setIsEligibilityLoading(true);
    try {
      const [eligRes, screenRes] = await Promise.all([
        donorsApi.checkEligibility(donor.id),
        donorsApi.listScreenings(donor.id),
      ]);
      if (activeDonor.current !== donor.id) return;
      setEligibility(eligRes.eligibility);
      setScreenings(screenRes.screenings);
    } catch (err) {
      notify.error("Failed to load donor clinical history", {
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      if (activeDonor.current === donor.id) setIsEligibilityLoading(false);
    }
  };

  const handleRegisterDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await donorsApi.register(newDonor);
      notify.success("Donor registered successfully", {
        description: `Donor #${res.donor.id} (${res.donor.name}) created.`,
      });
      setIsRegisterOpen(false);
      fetchDonors();
    } catch (err) {
      notify.error("Registration failed", {
        description: err instanceof Error ? err.message : "Validation error",
      });
    }
  };

  const handleRecordScreening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDonor) return;

    try {
      const res = await donorsApi.recordScreening(selectedDonor.id, newScreening);
      notify.success("Health screening recorded", {
        description: res.screening.is_eligible ? "Donor passed clinical vitals." : "Donor flagged ineligible.",
      });
      setIsScreeningOpen(false);
      handleSelectDonor(selectedDonor);
    } catch (err) {
      notify.error("Screening submission failed", {
        description: err instanceof Error ? err.message : "Error",
      });
    }
  };

  return (
    <div className="space-y-6 select-none font-body text-xs">
      {/* Action Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-quartz/40 border border-structural-line shadow-sm">
        <div className="flex items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-secondary-text" />
            <input
              type="text"
              placeholder="Search donor by name, phone..."
              value={searchQuery}
              onChange={(e) => { setPage(1); setSearchQuery(e.target.value); }}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-chamber border border-structural-line text-primary-text focus:outline-none focus:border-laser-emerald text-xs font-body"
            />
          </div>

          <select
            value={bloodGroupFilter}
            onChange={(e) => { setPage(1); setBloodGroupFilter(e.target.value); }}
            className="px-3 py-1.5 rounded-lg bg-chamber border border-structural-line text-primary-text focus:outline-none focus:border-laser-emerald text-xs font-mono"
            aria-label="Filter by Blood Group"
          >
            <option value="">All Blood Groups</option>
            {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>

          <Button size="sm" variant="ghost" onClick={fetchDonors} aria-label="Refresh donor registry">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={() => setIsRegisterOpen(true)}
          leftIcon={<UserPlus className="w-3.5 h-3.5" />}
        >
          Register New Donor
        </Button>
      </div>

      {/* Main Workspace Layout: Master Table (Left) + Detail Panel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donor Registry Table */}
        <div className="lg:col-span-7 border border-structural-line rounded-xl bg-chamber overflow-hidden shadow-md">
          <div className="p-3.5 border-b border-structural-line flex items-center justify-between font-mono font-bold text-primary-text text-xs">
            <span>REGISTERED DONORS ({totalCount})</span>
            {isLoading && <span className="text-secondary-text font-normal">Loading...</span>}
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-structural-line bg-quartz/40 text-[10px] font-mono text-secondary-text uppercase tracking-wider">
                  <th className="p-2.5">ID</th>
                  <th className="p-2.5">Donor Name</th>
                  <th className="p-2.5">Group</th>
                  <th className="p-2.5">Age/Sex</th>
                  <th className="p-2.5">Donations</th>
                  <th className="p-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-structural-line text-xs font-mono">
                {donors.length === 0 && !isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-secondary-text">
                      No registered donors match criteria.
                    </td>
                  </tr>
                ) : (
                  donors.map((d) => (
                    <tr
                      key={d.id}
                      onClick={() => handleSelectDonor(d)}
                      className={`hover:bg-quartz/60 cursor-pointer transition-colors ${
                        selectedDonor?.id === d.id ? "bg-arterial-crimson/10 border-l-2 border-arterial-crimson" : ""
                      }`}
                    >
                      <td className="p-2.5 font-bold text-secondary-text">#{d.id}</td>
                      <td className="p-2.5 font-semibold text-primary-text">{d.name}</td>
                      <td className="p-2.5">
                        <span className="px-1.5 py-0.5 rounded bg-quartz border border-structural-line font-bold text-arterial-crimson">
                          {d.blood_group}
                        </span>
                      </td>
                      <td className="p-2.5 text-secondary-text">{d.age}y / {d.gender}</td>
                      <td className="p-2.5 text-primary-text">{d.total_donations}</td>
                      <td className="p-2.5">
                        <Button size="sm" variant="outline" onClick={event => { event.stopPropagation(); handleSelectDonor(d); }}>
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination page={page} pages={pages} loading={isLoading} onChange={setPage} />
          </div>
        </div>

        {/* Selected Donor Clinical Dossier */}
        <div className="lg:col-span-5 border border-structural-line rounded bg-chamber p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line">
            <span className="font-bold text-primary-text flex items-center gap-2">
              <Activity className="w-4 h-4 text-laser-emerald" />
              CLINICAL DOSSIER
            </span>
            {selectedDonor && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsScreeningOpen(true)}
                leftIcon={<HeartPulse className="w-3.5 h-3.5" />}
              >
                Record Vitals
              </Button>
            )}
          </div>

          {!selectedDonor ? (
            <div className="p-12 text-center text-secondary-text">
              Select a donor from the registry to evaluate screening & donation eligibility.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Identity Banner */}
              <div className="p-3 rounded bg-quartz/40 border border-structural-line space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display font-black text-lg text-primary-text">{selectedDonor.name}</span>
                  <StatusPill status="available" label={selectedDonor.blood_group} />
                </div>
                <div className="text-[11px] text-secondary-text space-y-0.5">
                  <div>Contact: {selectedDonor.phone} | {selectedDonor.email || "No email"}</div>
                  <div>Location: {selectedDonor.city || "N/A"} | Type: {selectedDonor.donor_type}</div>
                </div>
              </div>

              {/* Authoritative Server Eligibility Evaluation */}
              <div className="p-3 rounded bg-quartz/60 border border-structural-line space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-secondary-text">BACKEND ELIGIBILITY:</span>
                  {isEligibilityLoading ? (
                    <span className="text-secondary-text">Evaluating...</span>
                  ) : eligibility?.is_eligible ? (
                    <span className="text-laser-emerald font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> ELIGIBLE FOR INTAKE
                    </span>
                  ) : (
                    <span className="text-arterial-crimson font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> DEFERRED / INELIGIBLE
                    </span>
                  )}
                </div>

                {eligibility && !eligibility.is_eligible && eligibility.reasons.length > 0 && (
                  <div className="p-2 rounded bg-arterial-crimson/10 border border-arterial-crimson/30 text-[10px] text-primary-text space-y-1">
                    {eligibility.reasons.map((r, i) => (
                      <div key={i}>• {r}</div>
                    ))}
                  </div>
                )}
              </div>

              {eligibility?.is_eligible && screenings[0]?.is_eligible && (
                <Button onClick={recordDonation} isLoading={collecting}>Record whole blood donation</Button>
              )}
              <CaliperDivider label="SCREENING HISTORY" />

              {/* Historical Vitals Screenings */}
              <div className="max-h-48 overflow-y-auto space-y-2">
                {screenings.length === 0 ? (
                  <div className="text-center text-secondary-text py-4">No historical screenings recorded.</div>
                ) : (
                  screenings.map((s) => (
                    <div key={s.id} className="p-2.5 rounded bg-quartz/30 border border-structural-line text-[11px] space-y-1">
                      <div className="flex justify-between font-bold text-primary-text">
                        <span>{s.screening_date}</span>
                        <span className={s.is_eligible ? "text-laser-emerald" : "text-arterial-crimson"}>
                          {s.is_eligible ? "PASSED" : "FAILED"}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-secondary-text text-[10px]">
                        <div>Hb: <span className="text-primary-text font-semibold">{s.hemoglobin_level} g/dL</span></div>
                        <div>BP: <span className="text-primary-text font-semibold">{s.bp}</span></div>
                        <div>Weight: <span className="text-primary-text font-semibold">{s.weight} kg</span></div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Register Donor Modal */}
      <Dialog
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register New Blood Donor"
        description="Record demographics and contact information into the immutable donor registry."
      >
        <form onSubmit={handleRegisterDonor} className="space-y-4">
          <FormField label="Full Name" required>
            <Input
              value={newDonor.name}
              onChange={(e) => setNewDonor({ ...newDonor, name: e.target.value })}
              placeholder="e.g. Eleanor Vance"
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Age (18-65)" required>
              <Input
                type="number"
                value={newDonor.age}
                onChange={(e) => setNewDonor({ ...newDonor, age: parseInt(e.target.value) || 18 })}
                min={18}
                max={65}
                required
              />
            </FormField>
            <FormField label="Gender" required>
              <select
                value={newDonor.gender}
                onChange={(e) => setNewDonor({ ...newDonor, gender: e.target.value })}
                className="w-full px-3 py-2 rounded bg-chamber border border-structural-line text-primary-text text-xs"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Blood Group" required>
              <select
                value={newDonor.blood_group}
                onChange={(e) => setNewDonor({ ...newDonor, blood_group: e.target.value })}
                className="w-full px-3 py-2 rounded bg-chamber border border-structural-line text-primary-text text-xs font-bold"
              >
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Phone Number" required>
              <Input
                value={newDonor.phone}
                onChange={(e) => setNewDonor({ ...newDonor, phone: e.target.value })}
                placeholder="e.g. +1-555-0199"
                required
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-structural-line">
            <Button type="button" variant="ghost" onClick={() => setIsRegisterOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Submit Registration</Button>
          </div>
        </form>
      </Dialog>

      {/* Record Health Screening Modal */}
      <Dialog
        isOpen={isScreeningOpen}
        onClose={() => setIsScreeningOpen(false)}
        title={`Record Clinical Vitals — ${selectedDonor?.name || ""}`}
        description="Verify physiological screening criteria before authorizing phlebotomy intake."
      >
        <form onSubmit={handleRecordScreening} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Hemoglobin (g/dL)" required>
              <Input
                type="number"
                step="0.1"
                value={newScreening.hemoglobin_level}
                onChange={(e) => setNewScreening({ ...newScreening, hemoglobin_level: parseFloat(e.target.value) || 0 })}
                required
              />
            </FormField>
            <FormField label="Blood Pressure (mmHg)" required>
              <Input
                value={newScreening.bp}
                onChange={(e) => setNewScreening({ ...newScreening, bp: e.target.value })}
                placeholder="120/80"
                required
              />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FormField label="Weight (kg)" required>
              <Input
                type="number"
                value={newScreening.weight}
                onChange={(e) => setNewScreening({ ...newScreening, weight: parseFloat(e.target.value) || 0 })}
                required
              />
            </FormField>
            <FormField label="Pulse (BPM)">
              <Input
                type="number"
                value={newScreening.pulse}
                onChange={(e) => setNewScreening({ ...newScreening, pulse: parseInt(e.target.value) || 0 })}
              />
            </FormField>
            <FormField label="Temp (°C)">
              <Input
                type="number"
                step="0.1"
                value={newScreening.temperature_celsius}
                onChange={(e) => setNewScreening({ ...newScreening, temperature_celsius: parseFloat(e.target.value) || 0 })}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-structural-line">
            <Button type="button" variant="ghost" onClick={() => setIsScreeningOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Submit Screening Vitals</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
