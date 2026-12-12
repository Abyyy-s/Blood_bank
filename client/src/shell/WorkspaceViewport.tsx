import { useLocation, Outlet, Link } from "react-router";
import { getCurrentWorkstation, getAuthorizedWorkstations } from "./workstations";
import { useAuth } from "@/auth/useAuth";
import { StatusPill } from "@/components/ui/StatusPill";
import { ArrowRight } from "lucide-react";

export function WorkspaceViewport() {
  const location = useLocation();
  const { user } = useAuth();

  const currentWs = getCurrentWorkstation(location.pathname);
  const authorizedWs = getAuthorizedWorkstations(user?.role);
  const isRootOverview = location.pathname === "/app" || location.pathname === "/app/";

  return (
    <main
      aria-label="Active Clinical Workspace"
      className="min-w-0 flex-1 overflow-y-auto bg-quartz p-3 sm:p-5 md:p-6 select-none"
    >
      <div key={location.pathname} className="station max-w-7xl mx-auto space-y-6">
        {/* Root Overview Welcome (Rendered only on /app index) */}
        {isRootOverview ? (
          <div className="space-y-6">
            {/* Command Center Hero Banner */}
            <div className="border border-structural-line rounded-xl bg-chamber p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-structural-line">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-laser-emerald/10 border border-laser-emerald/30 font-mono text-[11px] text-laser-emerald font-semibold">
                    <span className="w-2 h-2 rounded-full bg-laser-emerald animate-pulse" />
                    <span>Clinical Command Center</span>
                    <span className="border-l border-structural-line pl-2">All {authorizedWs.length} Workstations Active</span>
                  </div>
                  <h1 className="font-display font-black text-2xl sm:text-3xl text-primary-text tracking-tight uppercase">
                    Welcome, {user?.name || "Clinical Lead"}
                  </h1>
                </div>

                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="text-secondary-text">AUTHENTICATED ROLE:</span>
                  {user && <StatusPill status="available" label={user.role.toUpperCase()} size="sm" />}
                </div>
              </div>

              <p className="font-body text-sm sm:text-base text-secondary-text leading-relaxed max-w-3xl">
                Choose a workstation to begin.
              </p>

              {/* Quick Workstation Launch Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 pt-2">
                {authorizedWs.map((ws) => {
                  const Icon = ws.icon;
                  return (
                    <Link
                      key={ws.id}
                      to={ws.path}
                      className="p-4 rounded-lg bg-quartz/60 border border-structural-line hover:border-arterial-crimson/60 transition-all flex flex-col justify-between space-y-3 group shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded bg-chamber border border-structural-line flex items-center justify-center text-secondary-text group-hover:text-arterial-crimson transition-colors">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-mono text-[10px] text-secondary-text px-1.5 py-0.2 rounded bg-quartz border border-structural-line">
                          {ws.shortcutIndex}
                        </span>
                      </div>

                      <div>
                        <div className="font-display font-bold text-sm text-primary-text group-hover:text-arterial-crimson transition-colors">
                          {ws.name}
                        </div>
                        <div className="font-body text-xs text-secondary-text mt-0.5">
                          {ws.id === "donors" && "Phlebotomy intake & donor vitals"}
                          {ws.id === "lab" && "5-channel TTI optical testing"}
                          {ws.id === "inventory" && "Cryo stock & serialized ledger"}
                          {ws.id === "allocate" && "Trauma demand & FIFO matching"}
                          {ws.id === "hospital" && "ICU orders & courier dispatch"}
                          {ws.id === "audit" && "Cryptographic governance trail"}
                        </div>
                      </div>

                      <div className="flex items-center text-xs font-mono text-secondary-text group-hover:text-primary-text pt-2 border-t border-structural-line/60">
                        <span>Launch Station</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Active Workstation Route Outlet */
          <div className="space-y-6">
            {/* Workstation Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-structural-line gap-2 font-mono text-xs text-secondary-text">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-laser-emerald" />
                <span className="station-title">
                  {currentWs ? currentWs.name : "Clinical Command Center"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline">STATION ID: <span className="text-primary-text font-bold uppercase">{currentWs?.id || "ROOT"}</span></span>
                {user && <StatusPill status="available" label={user.role.toUpperCase()} size="sm" />}
              </div>
            </div>

            <Outlet />
          </div>
        )}
      </div>
    </main>
  );
}
