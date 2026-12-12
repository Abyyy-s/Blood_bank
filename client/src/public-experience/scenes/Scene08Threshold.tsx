import { useState, useContext } from "react";
import { ShieldCheck, Zap, Stethoscope, Building2 } from "lucide-react";
import { useNavigate, Link } from "react-router";
import { Button } from "@/components/ui/Button";
import { AuthContext } from "@/auth/authContextDef";
import { UserRole } from "@/auth/types";
import { notify } from "@/notifications/toast";

export function Scene08Threshold() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  const handleInstantLaunch = async (email: string, role: UserRole) => {
    setLoadingRole(role);
    try {
      if (auth?.login) {
        const password = email === "admin@lifelink.com" ? "admin123" : email === "staff@lifelink.com" ? "staff123" : "hospital123";
        await auth.login({ email, password, role });
        notify.success(`Authenticated as ${role} Lead`, {
          description: "Launching Clinical Operating System workspace.",
        });
        navigate("/app");
      } else {
        navigate("/login");
      }
    } catch {
      navigate("/login");
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-16 px-4 sm:px-6 select-none space-y-12 text-center">
      {/* Stage Badge & Title */}
      <div className="space-y-4 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-laser-emerald/40 bg-laser-emerald/10 font-mono text-xs text-laser-emerald font-semibold">
          <span className="w-2 h-2 rounded-full bg-laser-emerald animate-pulse" />
          <span>08 / Workstations</span>
        </div>

        <h2 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl text-primary-text tracking-tight uppercase leading-tight">Take the controls.</h2>

        <p className="font-body text-base sm:text-lg text-secondary-text leading-relaxed">Choose a demo role to explore Life Link, or use your own account to sign in.</p>
      </div>

      {/* 3 Interactive Operational Gateways */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        {/* Gateway 1: Administrator */}
        <div className="p-6 rounded-xl border border-structural-line bg-chamber hover:border-laser-emerald/60 transition-all flex flex-col justify-between space-y-6 shadow-xl relative overflow-hidden group">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-secondary-text font-mono text-xs">
              <span className="text-[10px] uppercase tracking-widest text-laser-emerald font-bold">LEVEL 01 ACCESS</span>
              <ShieldCheck className="w-4 h-4 text-laser-emerald" />
            </div>
            <div className="font-display font-bold text-xl text-primary-text">System Administrator</div>
            <p className="font-body text-xs text-secondary-text leading-relaxed">
              Full governance authority over all 6 workstations, cryptographic audit ledger, system telemetry, and user access.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-structural-line font-mono text-xs">
            <Button
              variant="primary"
              size="sm"
              className="w-full"
              isLoading={loadingRole === "Admin"}
              onClick={() => handleInstantLaunch("admin@lifelink.com", "Admin")}
              leftIcon={<Zap className="w-3.5 h-3.5" />}
            >
              1-Click Admin Launch
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-[11px] text-secondary-text hover:text-primary-text transition-colors">
                Admin Access →
              </Link>
            </div>
          </div>
        </div>

        {/* Gateway 2: Clinical Staff */}
        <div className="p-6 rounded-xl border border-structural-line bg-chamber hover:border-arterial-crimson/60 transition-all flex flex-col justify-between space-y-6 shadow-xl relative overflow-hidden group">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-secondary-text font-mono text-xs">
              <span className="text-[10px] uppercase tracking-widest text-arterial-crimson font-bold">LEVEL 02 ACCESS</span>
              <Stethoscope className="w-4 h-4 text-arterial-crimson" />
            </div>
            <div className="font-display font-bold text-xl text-primary-text">Clinical & Lab Staff</div>
            <p className="font-body text-xs text-secondary-text leading-relaxed">
              Donor intake vitals, 5-gate optical TTI testing, cryogenic inventory vault, and deterministic FIFO matching.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-structural-line font-mono text-xs">
            <Button
              variant="outline"
              size="sm"
              className="w-full border-arterial-crimson/40 text-arterial-crimson hover:bg-arterial-crimson/10"
              isLoading={loadingRole === "Staff"}
              onClick={() => handleInstantLaunch("staff@lifelink.com", "Staff")}
              leftIcon={<Zap className="w-3.5 h-3.5" />}
            >
              1-Click Staff Launch
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-[11px] text-secondary-text hover:text-primary-text transition-colors">
                Staff Workstation →
              </Link>
            </div>
          </div>
        </div>

        {/* Gateway 3: Hospital ICU */}
        <div className="p-6 rounded-xl border border-structural-line bg-chamber hover:border-cryo-cobalt/60 transition-all flex flex-col justify-between space-y-6 shadow-xl relative overflow-hidden group">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-secondary-text font-mono text-xs">
              <span className="text-[10px] uppercase tracking-widest text-cryo-cobalt font-bold">LEVEL 03 ACCESS</span>
              <Building2 className="w-4 h-4 text-cryo-cobalt" />
            </div>
            <div className="font-display font-bold text-xl text-primary-text">Hospital ICU Portal</div>
            <p className="font-body text-xs text-secondary-text leading-relaxed">
              Emergency blood requisition creation, real-time inventory queries, and cold-chain courier transit tracking.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-structural-line font-mono text-xs">
            <Button
              variant="outline"
              size="sm"
              className="w-full border-cryo-cobalt/40 text-cryo-cobalt hover:bg-cryo-cobalt/10"
              isLoading={loadingRole === "Hospital"}
              onClick={() => handleInstantLaunch("hospital@lifelink.com", "Hospital")}
              leftIcon={<Zap className="w-3.5 h-3.5" />}
            >
              1-Click Hospital Launch
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-[11px] text-secondary-text hover:text-primary-text transition-colors">
                Hospital Portal →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
