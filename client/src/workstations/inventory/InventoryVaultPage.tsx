import { Pagination } from "@/components/ui/Pagination";
import React, { useState, useEffect, useCallback } from "react";
import { inventoryApi, InventoryStockSummary, BloodUnit } from "@/api/clinicalApi";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { UnitIdentifier } from "@/components/clinical/UnitIdentifier";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { notify } from "@/notifications/toast";
import {
  Boxes,
  Thermometer,
  Search,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";

export function InventoryVaultPage() {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [summaries, setSummaries] = useState<InventoryStockSummary[]>([]);
  const [units, setUnits] = useState<BloodUnit[]>([]);
  const [totalUnits, setTotalUnits] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUnit, setSelectedUnit] = useState<BloodUnit | null>(null);

  // Filters
  const [bloodGroupFilter, setBloodGroupFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchBarcode, setSearchBarcode] = useState("");

  const fetchInventory = useCallback(async () => {
    setIsLoading(true);
    try {
      const [sumRes, unitRes] = await Promise.all([
        inventoryApi.getSummary({
          blood_group: bloodGroupFilter || undefined,
        }),
        inventoryApi.listUnits({
          blood_group: bloodGroupFilter || undefined,
          status: statusFilter || undefined,
          page,
          page_size: 25,
        }),
      ]);
      setSummaries(sumRes.summary || []);
      setPages(unitRes.total_pages);
      setUnits(unitRes.items || []);
      setTotalUnits(unitRes.total || 0);
    } catch (err) {
      notify.error("Failed to load inventory matrix", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [bloodGroupFilter, statusFilter, page]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleReconcile = async () => {
    try {
      const res = await inventoryApi.reconcile();
      notify.success("Inventory cache reconciled", {
        description: res.message,
      });
      fetchInventory();
    } catch (err) {
      notify.error("Reconciliation failed", {
        description: err instanceof Error ? err.message : "Error",
      });
    }
  };

  const handleSearchBarcode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchBarcode.trim()) {
      fetchInventory();
      return;
    }

    try {
      const res = await inventoryApi.getUnit(searchBarcode.trim());
      setSelectedUnit(res.unit);
      notify.info(`Located physical unit ${res.unit.unit_barcode}`);
    } catch (err) {
      notify.error("Unit not found", {
        description: err instanceof Error ? err.message : "Invalid barcode",
      });
    }
  };

  return (
    <div className="space-y-6 select-none font-body text-xs">
      {/* Top Vault Metrics & Reconciliation */}
      <div className="p-4 rounded-xl bg-quartz/40 border border-structural-line flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Boxes className="w-6 h-6 text-cryo-cobalt shrink-0" />
          <div>
            <div className="font-display font-bold text-base uppercase tracking-tight text-primary-text">
              Cryogenic Vault Matrix
            </div>
            <div className="text-[11px] font-mono text-secondary-text flex items-center gap-2">
              <Thermometer className="w-3.5 h-3.5 text-cryo-cobalt" />
              Simulated temperature: <span className="text-laser-emerald font-bold">3.8°C</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono">
          <Button size="sm" variant="ghost" onClick={fetchInventory} aria-label="Refresh inventory">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>

          <Button size="sm" variant="outline" onClick={handleReconcile}>
            Reconcile Stock
          </Button>
        </div>
      </div>

      {/* Aggregate Stock Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 font-mono">
        {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => {
          const groupSums = summaries.filter((s) => s.blood_group === bg);
          const avail = groupSums.reduce((acc, curr) => acc + (curr.available_count || 0), 0);
          const quar = groupSums.reduce((acc, curr) => acc + (curr.quarantined_count || 0), 0);

          return (
            <div
              key={bg}
              className="p-3 rounded-lg bg-chamber border border-structural-line text-center space-y-1 hover:border-cryo-cobalt/50 transition-colors shadow-sm"
            >
              <div className="font-bold text-sm text-arterial-crimson">{bg}</div>
              <div className="text-lg font-black text-primary-text">{avail}</div>
              <div className="text-[9px] text-secondary-text uppercase">
                {quar > 0 ? `${quar} Quar.` : "0 Quar."}
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="p-3 rounded bg-quartz/40 border border-structural-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form onSubmit={handleSearchBarcode} className="flex items-center gap-2 flex-1 max-w-sm">
          <Search className="w-4 h-4 text-secondary-text" />
          <input
            type="text"
            placeholder="Scan / Search Unit Barcode..."
            value={searchBarcode}
            onChange={(e) => setSearchBarcode(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded bg-chamber border border-structural-line text-primary-text text-xs focus:outline-none focus:border-cryo-cobalt"
          />
          <Button size="sm" type="submit" variant="ghost">Find</Button>
        </form>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-secondary-text" />
          <select
            value={bloodGroupFilter}
            onChange={(e) => { setPage(1); setBloodGroupFilter(e.target.value); }}
            className="px-2.5 py-1.5 rounded bg-chamber border border-structural-line text-primary-text text-xs"
            aria-label="Filter Blood Group"
          >
            <option value="">All Groups</option>
            {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
            className="px-2.5 py-1.5 rounded bg-chamber border border-structural-line text-primary-text text-xs"
            aria-label="Filter Status"
          >
            <option value="">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Quarantined">Quarantined</option>
            <option value="Reserved">Reserved</option>
            <option value="Issued">Issued</option>
            <option value="Discarded">Discarded</option>
          </select>
        </div>
      </div>

      {/* Serialized Units Table + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Physical Units Master List */}
        <div className="lg:col-span-8 border border-structural-line rounded bg-chamber overflow-hidden">
          <div className="p-3 border-b border-structural-line flex items-center justify-between font-bold text-primary-text">
            <span>SERIALIZED PHYSICAL BLOOD UNITS ({totalUnits})</span>
            {isLoading && <span className="text-secondary-text">Loading...</span>}
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-structural-line bg-quartz/40 text-[10px] text-secondary-text uppercase">
                  <th className="p-2.5">Unit Barcode</th>
                  <th className="p-2.5">Group</th>
                  <th className="p-2.5">Component</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Expiry Date</th>
                  <th className="p-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-structural-line text-xs">
                {units.length === 0 && !isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-secondary-text">
                      No serialized blood units matching criteria.
                    </td>
                  </tr>
                ) : (
                  units.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedUnit(u)}
                      className={`hover:bg-quartz/60 cursor-pointer transition-colors ${
                        selectedUnit?.id === u.id ? "bg-cryo-cobalt/10 border-l-2 border-cryo-cobalt" : ""
                      }`}
                    >
                      <td className="p-2.5 font-mono">
                        <UnitIdentifier unitId={u.unit_barcode} />
                      </td>
                      <td className="p-2.5">
                        <span className="px-1.5 py-0.5 rounded bg-quartz border border-structural-line font-bold text-arterial-crimson">
                          {u.blood_group}
                        </span>
                      </td>
                      <td className="p-2.5 text-secondary-text truncate max-w-[140px]">{u.component_type}</td>
                      <td className="p-2.5">
                        <StatusPill
                          status={
                            u.status === "Available"
                              ? "available"
                              : u.status === "Quarantined"
                              ? "quarantined"
                              : u.status === "Reserved"
                              ? "reserved"
                              : "discarded"
                          }
                          label={u.status.toUpperCase()}
                          size="sm"
                        />
                      </td>
                      <td className="p-2.5 text-secondary-text text-[11px]">{u.expiry_date}</td>
                      <td className="p-2.5">
                        <Button size="sm" variant="outline" onClick={() => setSelectedUnit(u)}>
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

        {/* Selected Unit Physical Dossier */}
        <div className="lg:col-span-4 border border-structural-line rounded bg-chamber p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line font-bold text-primary-text">
            <span>PHYSICAL UNIT DOSSIER</span>
          </div>

          {!selectedUnit ? (
            <div className="p-12 text-center text-secondary-text">
              Select a serialized blood unit to inspect thermal compliance & chain-of-custody.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded bg-quartz/40 border border-structural-line space-y-2">
                <UnitIdentifier unitId={selectedUnit.unit_barcode} />
                <div className="flex justify-between items-center pt-2">
                  <span className="font-bold text-primary-text">{selectedUnit.blood_group}</span>
                  <StatusPill
                    status={
                      selectedUnit.status === "Available"
                        ? "available"
                        : selectedUnit.status === "Quarantined"
                        ? "quarantined"
                        : selectedUnit.status === "Reserved"
                        ? "reserved"
                        : "discarded"
                    }
                    label={selectedUnit.status.toUpperCase()}
                  />
                </div>
              </div>

              <CaliperDivider label="UNIT TELEMETRY" />

              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between p-2 rounded bg-quartz/20 border border-structural-line">
                  <span className="text-secondary-text">Component:</span>
                  <span className="text-primary-text font-bold">{selectedUnit.component_type}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-quartz/20 border border-structural-line">
                  <span className="text-secondary-text">Volume:</span>
                  <span className="text-primary-text font-bold">{selectedUnit.volume_ml} mL</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-quartz/20 border border-structural-line">
                  <span className="text-secondary-text">Collection Date:</span>
                  <span className="text-primary-text">{selectedUnit.collection_date}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-quartz/20 border border-structural-line">
                  <span className="text-secondary-text">Expiry Date:</span>
                  <span className="text-primary-text font-bold text-serum-amber">{selectedUnit.expiry_date}</span>
                </div>
                <div className="flex justify-between p-2 rounded bg-quartz/20 border border-structural-line">
                  <span className="text-secondary-text">Location:</span>
                  <span className="text-laser-emerald font-bold">{selectedUnit.storage_location || "Not recorded"}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
