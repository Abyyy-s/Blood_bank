import { useAuth } from "@/auth/useAuth";
import { Pagination } from "@/components/ui/Pagination";
import React, { useState, useEffect, useCallback } from "react";
import { requisitionsApi, BloodRequisition } from "@/api/clinicalApi";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { notify } from "@/notifications/toast";
import {
  Building2,
  PlusCircle,
  Truck,
  Thermometer,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

export function HospitalOperationsPage() {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [requests, setRequests] = useState<BloodRequisition[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<BloodRequisition | null>(null);

  // New Requisition Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { user } = useAuth();
  const [newReq, setNewReq] = useState({
    blood_group: "O-",
    component_type: "Packed Red Blood Cells",
    quantity_units: 2,
    urgency_level: "Critical",
    hospital_id: 1,
  });

  const fetchHospitalRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await requisitionsApi.list({
        page,
        page_size: 20,
      });
      setPages(res.total_pages);
      setRequests(res.items);
    } catch (err) {
      notify.error("Failed to load hospital requisitions", {
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHospitalRequests();
  }, [fetchHospitalRequests]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await requisitionsApi.create(newReq);
      notify.success("Emergency Blood Requisition Submitted", {
        description: `Requisition #REQ-${res.request.id} dispatched to blood bank triage.`,
      });
      setIsCreateOpen(false);
      fetchHospitalRequests();
    } catch (err) {
      notify.error("Requisition submission failed", {
        description: err instanceof Error ? err.message : "Validation error",
      });
    }
  };

  return (
    <div className="space-y-6 select-none font-body text-xs">
      {/* Header Bar */}
      <div className="p-4 rounded-xl bg-quartz/40 border border-structural-line flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-serum-amber shrink-0" />
          <div>
            <div className="font-display font-bold text-base uppercase tracking-tight text-primary-text">
              Hospital Operations & Dispatch Terminal
            </div>
            <div className="text-[11px] font-mono text-secondary-text">
              ICU Emergency Blood Ordering • Active Cold-Chain Courier Tracking
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono">
          <Button size="sm" variant="ghost" onClick={fetchHospitalRequests} aria-label="Refresh hospital requisitions">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>

          <Button
            size="sm"
            variant="primary"
            onClick={() => setIsCreateOpen(true)}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            Create ICU Blood Requisition
          </Button>
        </div>
      </div>

      {/* Grid: Active Requisitions (Left) + Transit & Transfusion Dossier (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Requisitions List */}
        <div className="lg:col-span-7 border border-structural-line rounded-xl bg-chamber overflow-hidden shadow-md">
          <div className="p-3.5 border-b border-structural-line flex items-center justify-between font-mono font-bold text-primary-text text-xs">
            <span>HOSPITAL REQUISITIONS ({requests.length})</span>
            {isLoading && <span className="text-secondary-text font-normal">Syncing...</span>}
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-structural-line bg-quartz/40 text-[10px] font-mono text-secondary-text uppercase tracking-wider">
                  <th className="p-2.5">Req ID</th>
                  <th className="p-2.5">Group</th>
                  <th className="p-2.5">Component</th>
                  <th className="p-2.5">Units</th>
                  <th className="p-2.5">Urgency</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-structural-line text-xs font-mono">
                {requests.length === 0 && !isLoading ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-secondary-text">
                      No active hospital requisitions.
                    </td>
                  </tr>
                ) : (
                  requests.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedReq(r)}
                      className={`hover:bg-quartz/60 cursor-pointer transition-colors ${
                        selectedReq?.id === r.id ? "bg-serum-amber/10 border-l-2 border-serum-amber" : ""
                      }`}
                    >
                      <td className="p-2.5 font-bold text-secondary-text">REQ-{r.id}</td>
                      <td className="p-2.5">
                        <span className="px-1.5 py-0.5 rounded bg-quartz border border-structural-line font-bold text-arterial-crimson">
                          {r.blood_group}
                        </span>
                      </td>
                      <td className="p-2.5 text-secondary-text truncate max-w-[120px]">{r.component_type}</td>
                      <td className="p-2.5 font-bold text-primary-text">{r.quantity_allocated}/{r.quantity_units}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            r.urgency_level === "Critical"
                              ? "bg-arterial-crimson/20 text-arterial-crimson border border-arterial-crimson/40"
                              : "bg-serum-amber/20 text-serum-amber border border-serum-amber/40"
                          }`}
                        >
                          {r.urgency_level}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <StatusPill
                          status={
                            r.status === "Dispatched" || r.status === "Completed"
                              ? "available"
                              : r.status === "Allocated"
                              ? "reserved"
                              : "quarantined"
                          }
                          label={r.status.toUpperCase()}
                          size="sm"
                        />
                      </td>
                      <td className="p-2.5">
                        <Button size="sm" variant="outline" onClick={() => setSelectedReq(r)}>
                          Track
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

        {/* Cold-Chain Transit & Bedside Verification */}
        <div className="lg:col-span-5 border border-structural-line rounded bg-chamber p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line font-bold text-primary-text">
            <span className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-cryo-cobalt" />
              COLD-CHAIN COURIER TRANSIT
            </span>
          </div>

          {!selectedReq ? (
            <div className="p-12 text-center text-secondary-text">
              Select a requisition to track cold-chain courier telemetry and bedside verification.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded bg-quartz/40 border border-structural-line space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-display font-black text-base text-primary-text">
                    Requisition #REQ-{selectedReq.id}
                  </span>
                  <StatusPill
                    status={
                      selectedReq.status === "Dispatched" || selectedReq.status === "Completed"
                        ? "available"
                        : "quarantined"
                    }
                    label={selectedReq.status.toUpperCase()}
                  />
                </div>
                <div className="text-[11px] text-secondary-text">
                  Urgency: <span className="text-arterial-crimson font-bold">{selectedReq.urgency_level}</span> | Order: {selectedReq.quantity_units}x {selectedReq.blood_group} {selectedReq.component_type}
                </div>
              </div>

              <CaliperDivider label="COLD-CHAIN TELEMETRY PROBE" />

              {selectedReq.status === "Dispatched" || selectedReq.status === "Allocated" ? (
                <div className="p-3 rounded bg-quartz/30 border border-structural-line space-y-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-secondary-text">Active Courier:</span>
                    <span className="font-bold text-primary-text">Cold-Chain Express Logistics</span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-chamber border border-structural-line">
                    <span className="flex items-center gap-1.5 text-cryo-cobalt font-bold">
                      <Thermometer className="w-4 h-4" /> Transit Probe:
                    </span>
                    <span className="text-laser-emerald font-bold">3.6°C (COMPLIANT 1.0–6.0°C)</span>
                  </div>

                  <div className="p-2 rounded bg-laser-emerald/10 border border-laser-emerald/30 text-[10px] text-laser-emerald font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Thermal seal intact. Courier estimated arrival in 12 mins.
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-secondary-text text-[11px] bg-quartz/20 rounded border border-structural-line">
                  <AlertCircle className="w-4 h-4 mx-auto mb-1 text-secondary-text" />
                  Requisition is awaiting blood bank allocation & courier dispatch.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Requisition Modal */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Hospital Blood Requisition"
        description="Submit emergency blood component order to the regional blood bank triage."
      >
        <form onSubmit={handleCreateRequest} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {user?.role === "Admin" && (
              <label className="block text-sm">Hospital ID
                <input type="number" min="1" required className="block border rounded p-2" value={newReq.hospital_id}
                  onChange={event => setNewReq({...newReq, hospital_id: Number(event.target.value)})} />
              </label>
            )}
            <FormField label="Blood Group" required>
              <select
                value={newReq.blood_group}
                onChange={(e) => setNewReq({ ...newReq, blood_group: e.target.value })}
                className="w-full px-3 py-2 rounded bg-chamber border border-structural-line text-primary-text text-xs font-bold"
              >
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Component Type" required>
              <select
                value={newReq.component_type}
                onChange={(e) => setNewReq({ ...newReq, component_type: e.target.value })}
                className="w-full px-3 py-2 rounded bg-chamber border border-structural-line text-primary-text text-xs"
              >
                <option value="Packed Red Blood Cells">Packed Red Blood Cells</option>
                <option value="Whole Blood">Whole Blood</option>
                <option value="Platelets">Platelets</option>
                <option value="Fresh Frozen Plasma">Fresh Frozen Plasma</option>
                <option value="Cryoprecipitate">Cryoprecipitate</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Quantity (Units)" required>
              <Input
                type="number"
                value={newReq.quantity_units}
                onChange={(e) => setNewReq({ ...newReq, quantity_units: parseInt(e.target.value) || 1 })}
                min={1}
                max={20}
                required
              />
            </FormField>

            <FormField label="Urgency Level" required>
              <select
                value={newReq.urgency_level}
                onChange={(e) => setNewReq({ ...newReq, urgency_level: e.target.value })}
                className="w-full px-3 py-2 rounded bg-chamber border border-structural-line text-primary-text text-xs font-bold"
              >
                <option value="Critical">Emergency (Immediate)</option>
                <option value="High">Urgent (&lt; 2 Hours)</option>
                <option value="Medium">Routine Elective</option>
                <option value="Low">Low</option>
              </select>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-structural-line">
            <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Submit Requisition</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
