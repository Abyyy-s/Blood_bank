import { Pagination } from "@/components/ui/Pagination";
import React, { useState, useEffect, useCallback } from "react";
import { labApi, LabTest } from "@/api/clinicalApi";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { notify } from "@/notifications/toast";
import {
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  PlusCircle,
  RefreshCw,
  Zap,
} from "lucide-react";

export function LaboratoryTtiPage() {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedTest, setSelectedTest] = useState<LabTest | null>(null);

  // Record Test Modal
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [newTest, setNewTest] = useState({
    donation_id: 1,
    hiv_status: "Negative",
    hbv_status: "Negative",
    hcv_status: "Negative",
    syphilis_status: "Negative",
    malaria_status: "Negative",
    confirmatory_blood_group: "O+",
    remarks: "Standard 5-pathogen optical assay batch verification.",
  });

  const fetchTests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await labApi.listTests({
        status: statusFilter || undefined,
        page,
        page_size: 20,
      });
      setPages(res.total_pages);
      setTests(res.items);
      setTotalCount(res.total);
    } catch (err) {
      notify.error("Failed to load laboratory tests", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const handleRecordTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await labApi.recordTest(newTest);
      notify.success("Laboratory TTI test recorded", {
        description: `Outcome: ${res.overall_tti_status}. ${res.child_units.length} unit(s) updated.`,
      });
      setIsRecordModalOpen(false);
      fetchTests();
      if (res.lab_test) setSelectedTest(res.lab_test);
    } catch (err) {
      notify.error("TTI submission failed", {
        description: err instanceof Error ? err.message : "Error",
      });
    }
  };

  const pathogens = [
    { id: "hiv_status", name: "HIV 1/2", key: "hiv_status" as const },
    { id: "hbv_status", name: "Hepatitis B (HBV)", key: "hbv_status" as const },
    { id: "hcv_status", name: "Hepatitis C (HCV)", key: "hcv_status" as const },
    { id: "syphilis_status", name: "Treponema (Syphilis)", key: "syphilis_status" as const },
    { id: "malaria_status", name: "Plasmodium (Malaria)", key: "malaria_status" as const },
  ];

  return (
    <div className="space-y-6 select-none font-body text-xs">
      {/* Control Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-quartz/40 border border-structural-line shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-laser-emerald" />
            <span className="font-display font-bold text-sm text-primary-text">
              Spectrophotometric Pathogen Clearance
            </span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
            className="px-3 py-1.5 rounded-lg bg-chamber border border-structural-line text-primary-text focus:outline-none focus:border-laser-emerald text-xs font-mono"
            aria-label="Filter by TTI Status"
          >
            <option value="">All TTI Results</option>
            <option value="Passed">Passed (Optical Non-Reactive)</option>
            <option value="Failed">Failed (Pathogen Reactive)</option>
          </select>

          <Button size="sm" variant="ghost" onClick={fetchTests} aria-label="Refresh laboratory assays">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="primary"
            onClick={() => setIsRecordModalOpen(true)}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            Record Lab Assay
          </Button>
        </div>
      </div>

      {/* Main Grid: Tests Queue (Left) + Optical Gate Dossier (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lab Tests Queue Table */}
        <div className="lg:col-span-7 border border-structural-line rounded-xl bg-chamber overflow-hidden shadow-md">
          <div className="p-3.5 border-b border-structural-line flex items-center justify-between font-mono font-bold text-primary-text text-xs">
            <span>LABORATORY TTI ASSAYS ({totalCount})</span>
            {isLoading && <span className="text-secondary-text font-normal">Syncing...</span>}
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-structural-line bg-quartz/40 text-[10px] font-mono text-secondary-text uppercase tracking-wider">
                  <th className="p-2.5">Test ID</th>
                  <th className="p-2.5">Donation</th>
                  <th className="p-2.5">Confirmatory</th>
                  <th className="p-2.5">Outcome</th>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-structural-line text-xs">
                {tests.length === 0 && !isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-secondary-text">
                      No laboratory TTI assays found.
                    </td>
                  </tr>
                ) : (
                  tests.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedTest(t)}
                      className={`hover:bg-quartz/60 cursor-pointer transition-colors ${
                        selectedTest?.id === t.id ? "bg-laser-emerald/10 border-l-2 border-laser-emerald" : ""
                      }`}
                    >
                      <td className="p-2.5 font-bold text-secondary-text">TTI-{t.id}</td>
                      <td className="p-2.5 font-semibold text-primary-text">DON-{t.donation_id}</td>
                      <td className="p-2.5">
                        <span className="px-1.5 py-0.5 rounded bg-quartz border border-structural-line font-bold text-arterial-crimson">
                          {t.confirmatory_blood_group}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <StatusPill
                          status={t.overall_tti_status === "Passed" ? "available" : "discarded"}
                          label={t.overall_tti_status.toUpperCase()}
                          size="sm"
                        />
                      </td>
                      <td className="p-2.5 text-secondary-text text-[11px]">{t.test_date}</td>
                      <td className="p-2.5">
                        <Button size="sm" variant="outline" onClick={() => setSelectedTest(t)}>
                          Examine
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

        {/* Selected Test 5-Gate Optical Breakdown */}
        <div className="lg:col-span-5 border border-structural-line rounded bg-chamber p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line">
            <span className="font-bold text-primary-text flex items-center gap-2">
              <Zap className="w-4 h-4 text-laser-emerald" />
              5-GATE PATHOGEN ASSAY DOSSIER
            </span>
          </div>

          {!selectedTest ? (
            <div className="p-12 text-center text-secondary-text">
              Select an assay from the queue to inspect 5-pathogen optical clearance.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Header Status */}
              <div className="p-3 rounded bg-quartz/40 border border-structural-line space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display font-black text-base text-primary-text">
                    Assay #TTI-{selectedTest.id}
                  </span>
                  <StatusPill
                    status={selectedTest.overall_tti_status === "Passed" ? "available" : "discarded"}
                    label={selectedTest.overall_tti_status.toUpperCase()}
                  />
                </div>
                <div className="text-[11px] text-secondary-text">
                  Associated Donation: <span className="font-bold text-primary-text">DON-{selectedTest.donation_id}</span>
                </div>
              </div>

              <CaliperDivider label="5-PATHOGEN CLEARANCE GATES" />

              {/* 5-Gate Matrix */}
              <div className="space-y-2">
                {pathogens.map((p) => {
                  const status = selectedTest[p.key];
                  const isNegative = status === "Negative";

                  return (
                    <div
                      key={p.id}
                      className="p-2.5 rounded bg-quartz/30 border border-structural-line flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-primary-text">{p.name}</span>
                      <span
                        className={`font-bold flex items-center gap-1.5 ${
                          isNegative ? "text-laser-emerald" : "text-arterial-crimson"
                        }`}
                      >
                        {isNegative ? (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5" /> Non-Reactive (Passed)
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="w-3.5 h-3.5" /> REACTIVE (LOCKOUT)
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              {selectedTest.remarks && (
                <div className="p-2.5 rounded bg-quartz/20 border border-structural-line text-[11px] text-secondary-text">
                  <span className="font-bold text-primary-text">Technician Remarks:</span> {selectedTest.remarks}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Record Laboratory Test Modal */}
      <Dialog
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        title="Record 5-Pathogen Laboratory TTI Assay"
        description="Verify infectious disease testing outcomes to trigger quarantine gate transition."
      >
        <form onSubmit={handleRecordTest} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Donation ID" required>
              <Input
                type="number"
                value={newTest.donation_id}
                onChange={(e) => setNewTest({ ...newTest, donation_id: parseInt(e.target.value) || 1 })}
                required
              />
            </FormField>
            <FormField label="Confirmatory Group" required>
              <select
                value={newTest.confirmatory_blood_group}
                onChange={(e) => setNewTest({ ...newTest, confirmatory_blood_group: e.target.value })}
                className="w-full px-3 py-2 rounded bg-chamber border border-structural-line text-primary-text text-xs font-bold"
              >
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="space-y-2 pt-2 border-t border-structural-line">
            <div className="text-[11px] font-bold text-secondary-text uppercase">Pathogen Results</div>
            {pathogens.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-2 rounded bg-quartz/40 border border-structural-line">
                <span className="text-xs font-semibold text-primary-text">{p.name}</span>
                <select
                  value={newTest[p.key]}
                  onChange={(e) => setNewTest({ ...newTest, [p.key]: e.target.value })}
                  className="px-2 py-1 rounded bg-chamber border border-structural-line text-xs font-bold text-primary-text"
                >
                  <option value="Negative">Negative (Cleared)</option>
                  <option value="Positive">Positive (Reactive)</option>
                  <option value="Indeterminate">Indeterminate</option>
                </select>
              </div>
            ))}
          </div>

          <FormField label="Technician Remarks">
            <Input
              value={newTest.remarks}
              onChange={(e) => setNewTest({ ...newTest, remarks: e.target.value })}
              placeholder="Lot batch notes, calibration check..."
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-4 border-t border-structural-line">
            <Button type="button" variant="ghost" onClick={() => setIsRecordModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Certify & Release Assay</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
