import { Pagination } from "@/components/ui/Pagination";
import React, { useState, useEffect, useCallback } from "react";
import { requisitionsApi, BloodRequisition, FifoAllocationResult } from "@/api/clinicalApi";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { UnitIdentifier } from "@/components/clinical/UnitIdentifier";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { notify } from "@/notifications/toast";
import {
  Cpu,
  CheckCircle2,
  XCircle,
  Truck,
  RefreshCw,
  Clock,
  Layers,
} from "lucide-react";

export function FifoAllocationPage() {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [requests, setRequests] = useState<BloodRequisition[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedReq, setSelectedReq] = useState<BloodRequisition | null>(null);
  const [lastAllocationResult, setLastAllocationResult] = useState<FifoAllocationResult | null>(null);

  // Dispatch Modal
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);
  const [courierName, setCourierName] = useState("Cold-Chain Logistics Unit 4");
  const [trackingNumber, setTrackingNumber] = useState("CC-TRK-8842");

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await requisitionsApi.list({
        status: statusFilter || undefined,
        page,
        page_size: 20,
      });
      setPages(res.total_pages);
      setRequests(res.items);
      setTotalCount(res.total);
    } catch (err) {
      notify.error("Failed to load requisitions", {
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleTriage = async (action: "approve" | "reject") => {
    if (!selectedReq) return;
    try {
      const reason = action === "reject" ? window.prompt("Reason for rejection")?.trim() : undefined;
      if (action === "reject" && !reason) return;
      const res = await requisitionsApi.triage(selectedReq.id, action, reason);
      notify.success(`Requisition #${selectedReq.id} ${action === "approve" ? "Approved" : "Rejected"}`);
      setSelectedReq(res.request);
      fetchRequests();
    } catch (err) {
      notify.error("Triage action failed", {
        description: err instanceof Error ? err.message : "Error",
      });
    }
  };

  const handleExecuteFifo = async () => {
    if (!selectedReq) return;
    try {
      const res = await requisitionsApi.allocateFifo(selectedReq.id);
      setLastAllocationResult(res.result);
      notify.success("Deterministic FIFO Allocation Confirmed", {
        description: `Allocated ${res.result.quantity_allocated} physical unit(s).`,
      });
      fetchRequests();
      // Reload selected requisition
      const reqRes = await requisitionsApi.get(selectedReq.id);
      setSelectedReq(reqRes.request);
    } catch (err) {
      notify.error("Allocation conflict / Insufficient stock", {
        description: err instanceof Error ? err.message : "Stock error",
      });
    }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      await requisitionsApi.dispatch(selectedReq.id, courierName, trackingNumber);
      notify.success(`Requisition #${selectedReq.id} Dispatched to Courier`, {
        description: `Transit Courier: ${courierName}`,
      });
      setIsDispatchOpen(false);
      fetchRequests();
      const reqRes = await requisitionsApi.get(selectedReq.id);
      setSelectedReq(reqRes.request);
    } catch (err) {
      notify.error("Dispatch failed", {
        description: err instanceof Error ? err.message : "Error",
      });
    }
  };

  return (
    <div className="space-y-6 select-none font-body text-xs">
      {/* FIFO Engine Status Header */}
      <div className="p-4 rounded-xl bg-quartz/40 border border-structural-line flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Cpu className="w-6 h-6 text-arterial-crimson shrink-0" />
          <div>
            <div className="font-display font-bold text-base uppercase tracking-tight text-primary-text">
              Deterministic FIFO Allocator
            </div>
            <div className="text-[11px] font-mono text-secondary-text">
              Oldest-Viable Expiry Match • Zero-Discard Allocation Authority
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono">
          <select
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
            className="px-3 py-1.5 rounded-lg bg-chamber border border-structural-line text-primary-text text-xs"
            aria-label="Filter by Status"
          >
            <option value="">All Requisition Statuses</option>
            <option value="Pending">Pending Triage</option>
            <option value="Approved">Approved (Ready to Allocate)</option>
            <option value="Allocated">Allocated (Ready to Dispatch)</option>
            <option value="Dispatched">Dispatched</option>
          </select>

          <Button size="sm" variant="ghost" onClick={fetchRequests} aria-label="Refresh requisitions">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Main Grid: Requisitions Queue (Left) + Allocation Console (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Requisitions Queue Table */}
        <div className="lg:col-span-7 border border-structural-line rounded-xl bg-chamber overflow-hidden shadow-md">
          <div className="p-3.5 border-b border-structural-line flex items-center justify-between font-mono font-bold text-primary-text text-xs">
            <span>CLINICAL REQUISITIONS QUEUE ({totalCount})</span>
            {isLoading && <span className="text-secondary-text font-normal">Syncing...</span>}
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-structural-line bg-quartz/40 text-[10px] font-mono text-secondary-text uppercase tracking-wider">
                  <th className="p-2.5">Req ID</th>
                  <th className="p-2.5">Hospital</th>
                  <th className="p-2.5">Group</th>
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
                      No active blood requisitions in queue.
                    </td>
                  </tr>
                ) : (
                  requests.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedReq(r)}
                      className={`hover:bg-quartz/60 cursor-pointer transition-colors ${
                        selectedReq?.id === r.id ? "bg-arterial-crimson/10 border-l-2 border-arterial-crimson" : ""
                      }`}
                    >
                      <td className="p-2.5 font-bold text-secondary-text">REQ-{r.id}</td>
                      <td className="p-2.5 font-semibold text-primary-text truncate max-w-[120px]">
                        {r.hospital_name || `Hospital #${r.hospital_id}`}
                      </td>
                      <td className="p-2.5">
                        <span className="px-1.5 py-0.5 rounded bg-quartz border border-structural-line font-bold text-arterial-crimson">
                          {r.blood_group}
                        </span>
                      </td>
                      <td className="p-2.5 text-primary-text font-bold">
                        {r.quantity_allocated}/{r.quantity_units}
                      </td>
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
                            r.status === "Allocated" || r.status === "Completed"
                              ? "available"
                              : r.status === "Approved"
                              ? "reserved"
                              : "quarantined"
                          }
                          label={r.status.toUpperCase()}
                          size="sm"
                        />
                      </td>
                      <td className="p-2.5">
                        <Button size="sm" variant="outline" onClick={() => setSelectedReq(r)}>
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

        {/* Allocation Action Console */}
        <div className="lg:col-span-5 border border-structural-line rounded bg-chamber p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line font-bold text-primary-text">
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-arterial-crimson" />
              FIFO ALLOCATION CONSOLE
            </span>
          </div>

          {!selectedReq ? (
            <div className="p-12 text-center text-secondary-text">
              Select a requisition from the queue to triage or execute deterministic FIFO allocation.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Requisition Overview Banner */}
              <div className="p-3 rounded bg-quartz/40 border border-structural-line space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-display font-black text-base text-primary-text">
                    Requisition #REQ-{selectedReq.id}
                  </span>
                  <StatusPill
                    status={
                      selectedReq.status === "Allocated" || selectedReq.status === "Completed"
                        ? "available"
                        : selectedReq.status === "Approved"
                        ? "reserved"
                        : "quarantined"
                    }
                    label={selectedReq.status.toUpperCase()}
                  />
                </div>
                <div className="text-[11px] text-secondary-text space-y-0.5">
                  <div>Target: {selectedReq.hospital_name || `Hospital ID #${selectedReq.hospital_id}`}</div>
                  <div>
                    Requested: <span className="font-bold text-primary-text">{selectedReq.quantity_units}x {selectedReq.blood_group} {selectedReq.component_type}</span>
                  </div>
                </div>
              </div>

              {/* Triage & Allocation Action Trigger */}
              <div className="p-3 rounded bg-quartz/60 border border-structural-line space-y-3">
                <div className="text-[10px] text-secondary-text uppercase font-bold">Clinical Operations Action</div>

                {selectedReq.status === "Pending" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      className="flex-1"
                      onClick={() => handleTriage("approve")}
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      Approve Triage
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleTriage("reject")}
                      leftIcon={<XCircle className="w-3.5 h-3.5" />}
                    >
                      Reject
                    </Button>
                  </div>
                )}

                {selectedReq.status === "Approved" && (
                  <Button
                    size="sm"
                    variant="primary"
                    className="w-full"
                    onClick={handleExecuteFifo}
                    leftIcon={<Cpu className="w-3.5 h-3.5" />}
                  >
                    Execute Deterministic FIFO Allocation
                  </Button>
                )}

                {selectedReq.status === "Allocated" && (
                  <Button
                    size="sm"
                    variant="primary"
                    className="w-full"
                    onClick={() => setIsDispatchOpen(true)}
                    leftIcon={<Truck className="w-3.5 h-3.5" />}
                  >
                    Dispatch Allocated Units
                  </Button>
                )}

                {selectedReq.status === "Dispatched" && (
                  <div className="text-center p-2 text-laser-emerald font-bold text-xs flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Units In Transit Under Active Cold-Chain
                  </div>
                )}
              </div>

              <CaliperDivider label="ALLOCATED PHYSICAL UNITS" />

              {/* Allocation List */}
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {lastAllocationResult?.requisition_id === selectedReq.id && lastAllocationResult.allocations.length > 0 ? (
                  lastAllocationResult.allocations.map((a) => (
                    <div key={a.allocation_id} className="p-2.5 rounded bg-quartz/40 border border-structural-line flex items-center justify-between">
                      <UnitIdentifier unitId={a.unit_barcode} />
                      <div className="text-[11px] text-right">
                        <div className="font-bold text-laser-emerald">LOCKED</div>
                        <div className="text-[9px] text-secondary-text flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Exp: {a.expiry_date}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-secondary-text text-[11px]">
                    {selectedReq.quantity_allocated > 0
                      ? `${selectedReq.quantity_allocated} units allocated on server.`
                      : "No units allocated yet."}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dispatch Modal */}
      <Dialog
        isOpen={isDispatchOpen}
        onClose={() => setIsDispatchOpen(false)}
        title={`Dispatch Requisition #REQ-${selectedReq?.id || ""}`}
        description="Authorize cold-chain courier transport and transition units to Issued state."
      >
        <form onSubmit={handleDispatch} className="space-y-4">
          <FormField label="Courier Provider" required>
            <Input
              value={courierName}
              onChange={(e) => setCourierName(e.target.value)}
              placeholder="e.g. Life Link Express Courier Unit 1"
              required
            />
          </FormField>
          <FormField label="Cold-Chain Tracking Number">
            <Input
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. CC-TRK-9901"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-4 border-t border-structural-line">
            <Button type="button" variant="ghost" onClick={() => setIsDispatchOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Authorize Handover & Dispatch</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
