import { useAuth } from "@/auth/useAuth";
import { getCsrfToken } from "@/api/apiClient";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { LogOut, ShieldCheck, User as UserIcon, Building2 } from "lucide-react";
import { useNavigate } from "react-router";

export function ProtectedShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const csrfToken = getCsrfToken();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-quartz text-primary-text flex flex-col justify-between selection:bg-arterial-crimson selection:text-white select-none">
      {/* Top Application Bar */}
      <header className="border-b border-structural-line bg-chamber px-6 py-3.5 flex items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-laser-emerald animate-pulse" />
          <span className="font-display font-bold uppercase tracking-tight text-sm text-primary-text">
            Life Link OS
          </span>
          <span className="text-secondary-text px-2 py-0.5 border border-structural-line rounded bg-quartz">
            Phase 4 Security Boundary Active
          </span>
        </div>

        {/* User Identity & Logout Action */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-secondary-text">
            <UserIcon className="w-3.5 h-3.5" />
            <span className="text-primary-text font-semibold">{user?.name}</span>
            <span className="text-[10px]">({user?.email})</span>
          </div>

          {user && <StatusPill status="available" label={user.role.toUpperCase()} size="sm" />}

          <Button
            size="sm"
            variant="outline"
            onClick={handleLogout}
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Main Authenticated Boundary Stage */}
      <main className="max-w-4xl mx-auto w-full my-auto p-6 space-y-6">
        <div className="border border-structural-line rounded-lg bg-chamber p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-structural-line text-xs font-mono text-secondary-text">
            <span>AUTHENTICATED CLINICAL WORKSPACE BOUNDARY</span>
            <span className="text-laser-emerald font-semibold">SESSION VERIFIED</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display font-black text-2xl sm:text-3xl text-primary-text tracking-tight uppercase">
              Welcome, {user?.name}
            </h1>
            <p className="font-body text-sm text-secondary-text leading-relaxed">
              You are securely authenticated into the Life Link operating system with{" "}
              <span className="text-primary-text font-mono font-semibold">{user?.role}</span> permissions. Real session cookies and CSRF handshake are verified against the frozen Flask REST backend.
            </p>
          </div>

          {/* Session Diagnostics Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs pt-2">
            <div className="p-3.5 rounded border border-structural-line bg-quartz/50 flex flex-col justify-between space-y-1">
              <span className="text-[10px] text-secondary-text uppercase">Session User ID</span>
              <span className="font-bold text-sm text-primary-text tabular-nums">#{user?.id}</span>
              <span className="text-[10px] text-laser-emerald flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> HttpOnly Verified
              </span>
            </div>

            <div className="p-3.5 rounded border border-structural-line bg-quartz/50 flex flex-col justify-between space-y-1">
              <span className="text-[10px] text-secondary-text uppercase">CSRF Handshake</span>
              <span className="font-bold text-xs text-primary-text truncate">
                {csrfToken ? `${csrfToken.slice(0, 16)}...` : "Memory Bound"}
              </span>
              <span className="text-[10px] text-laser-emerald">Active on Mutations</span>
            </div>

            <div className="p-3.5 rounded border border-structural-line bg-quartz/50 flex flex-col justify-between space-y-1">
              <span className="text-[10px] text-secondary-text uppercase">Assigned Facility</span>
              <span className="font-bold text-sm text-primary-text">
                {user?.facility_id ? `Facility #${user.facility_id}` : "Global Network"}
              </span>
              <span className="text-[10px] text-secondary-text flex items-center gap-1">
                <Building2 className="w-3 h-3" /> Data Scoped
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-structural-line p-4 bg-chamber font-mono text-xs text-secondary-text flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          <span>SECURITY AUTHORITY: </span>
          <span className="text-primary-text">FLASK 3.1 REST BACKEND (SESSION COOKIE AUTH)</span>
        </div>
        <div className="text-laser-emerald font-semibold">
          ZERO LOCALSTORAGE CREDENTIAL LEAKAGE
        </div>
      </footer>
    </div>
  );
}
