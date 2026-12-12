import { Pagination } from "@/components/ui/Pagination";
import { useState, useEffect, useCallback } from "react";
import { auditApi, AuditLogEvent } from "@/api/clinicalApi";
import { Button } from "@/components/ui/Button";
import { CaliperDivider } from "@/components/ui/CaliperDivider";
import { notify } from "@/notifications/toast";
import {
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  Code2,
} from "lucide-react";

export function AuditLedgerPage() {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [logs, setLogs] = useState<AuditLogEvent[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogEvent | null>(null);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await auditApi.list({
        action: actionFilter || undefined,
        page,
        page_size: 25,
      });
      setPages(res.total_pages);
      setLogs(res.items);
      setTotalCount(res.total);
    } catch (err) {
      notify.error("Failed to load audit trail", {
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="space-y-6 select-none font-body text-xs">
      {/* Header */}
      <div className="p-4 rounded-xl bg-quartz/40 border border-structural-line flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-laser-emerald shrink-0" />
          <div>
            <div className="font-display font-bold text-base uppercase tracking-tight text-primary-text">
              Cryptographic Audit & Governance Ledger
            </div>
            <div className="text-[11px] font-mono text-secondary-text">
              Immutable Technical Event Stream • Authoritative Security Log
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono">
          <SlidersHorizontal className="w-3.5 h-3.5 text-secondary-text" />
          <select
            value={actionFilter}
            onChange={(e) => { setPage(1); setActionFilter(e.target.value); }}
            className="px-3 py-1.5 rounded-lg bg-chamber border border-structural-line text-primary-text text-xs"
            aria-label="Filter Action Type"
          >
            <option value="">All Audit Actions</option>
            <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
            <option value="DONOR_REGISTERED">DONOR_REGISTERED</option>
            <option value="SCREENING_RECORDED">SCREENING_RECORDED</option>
            <option value="LAB_TEST_RECORDED">LAB_TEST_RECORDED</option>
            <option value="DONATION_INTAKE">DONATION_INTAKE</option>
            <option value="REQUISITION_ALLOCATED">REQUISITION_ALLOCATED</option>
            <option value="REQUISITION_DISPATCHED">REQUISITION_DISPATCHED</option>
          </select>

          <Button size="sm" variant="ghost" onClick={fetchLogs} aria-label="Refresh audit trail">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Grid: Audit Event Stream (Left) + Event JSON & Hash Dossier (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Logs Table */}
        <div className="lg:col-span-7 border border-structural-line rounded-xl bg-chamber overflow-hidden shadow-md">
          <div className="p-3.5 border-b border-structural-line flex items-center justify-between font-mono font-bold text-primary-text text-xs">
            <span>IMMUTABLE AUDIT EVENTS ({totalCount})</span>
            {isLoading && <span className="text-secondary-text font-normal">Syncing...</span>}
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-structural-line bg-quartz/40 text-[10px] font-mono text-secondary-text uppercase tracking-wider">
                  <th className="p-2.5">Log ID</th>
                  <th className="p-2.5">Action</th>
                  <th className="p-2.5">Entity</th>
                  <th className="p-2.5">User</th>
                  <th className="p-2.5">Timestamp</th>
                  <th className="p-2.5">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-structural-line text-xs">
                {logs.length === 0 && !isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-secondary-text">
                      No audit events recorded.
                    </td>
                  </tr>
                ) : (
                  logs.map((l) => (
                    <tr
                      key={l.id}
                      onClick={() => setSelectedLog(l)}
                      className={`hover:bg-quartz/60 cursor-pointer transition-colors ${
                        selectedLog?.id === l.id ? "bg-laser-emerald/10 border-l-2 border-laser-emerald" : ""
                      }`}
                    >
                      <td className="p-2.5 font-bold text-secondary-text">#{l.id}</td>
                      <td className="p-2.5 font-bold text-laser-emerald truncate max-w-[130px]">{l.action}</td>
                      <td className="p-2.5 text-secondary-text">{l.entity_type} #{l.entity_id}</td>
                      <td className="p-2.5 text-primary-text truncate max-w-[100px]">
                        {l.user_email || `User #${l.user_id}`}
                      </td>
                      <td className="p-2.5 text-secondary-text text-[10px]">{l.timestamp}</td>
                      <td className="p-2.5">
                        <Button size="sm" variant="outline" onClick={() => setSelectedLog(l)}>
                          View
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

        {/* Selected Log Event Technical Dossier */}
        <div className="lg:col-span-5 border border-structural-line rounded bg-chamber p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-structural-line font-bold text-primary-text">
            <span className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-laser-emerald" />
              EVENT RECORD METADATA
            </span>
          </div>

          {!selectedLog ? (
            <div className="p-12 text-center text-secondary-text">
              Select an audit event from the stream to inspect transaction metadata and payload.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded bg-quartz/40 border border-structural-line space-y-2 text-[11px]">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-laser-emerald text-sm">{selectedLog.action}</span>
                  <span className="text-secondary-text">LOG #{selectedLog.id}</span>
                </div>
                <div className="text-secondary-text">Actor: {selectedLog.user_email || `User ID ${selectedLog.user_id}`}</div>
                <div className="text-secondary-text">IP: {selectedLog.ip_address || "127.0.0.1"}</div>
                <div className="text-secondary-text">Timestamp: {selectedLog.timestamp}</div>
              </div>

              <CaliperDivider label="TRANSACTION DIFF / PAYLOAD" />

              <div className="p-3 rounded bg-quartz/60 border border-structural-line max-h-64 overflow-y-auto">
                <pre className="text-[11px] text-primary-text whitespace-pre-wrap font-mono">
                  {typeof selectedLog.details === "object"
                    ? JSON.stringify(selectedLog.details, null, 2)
                    : selectedLog.details || "No supplementary JSON details attached."}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
