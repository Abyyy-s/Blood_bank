import { useAuth } from "@/auth/useAuth";
import { getCurrentWorkstation } from "./workstations";
import { useLocation, useNavigate, Link } from "react-router";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import {
  LogOut,
  Command,
  Menu,
  X,
  Activity,
  Droplet,
} from "lucide-react";

export interface TopBarProps {
  onOpenCommandPalette: () => void;
  isMobileNavOpen: boolean;
  onToggleMobileNav: () => void;
}

export function TopBar({
  onOpenCommandPalette,
  isMobileNavOpen,
  onToggleMobileNav,
}: TopBarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const currentWs = getCurrentWorkstation(location.pathname);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-chamber border-b border-structural-line px-4 sm:px-6 flex items-center justify-between select-none shadow-sm">
      {/* Brand & Mobile Navigation Toggle */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="md:hidden p-1.5 rounded border border-structural-line text-secondary-text hover:text-primary-text cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label={isMobileNavOpen ? "Close navigation" : "Open navigation"}
        >
          {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Link to="/app" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <Droplet fill="currentColor" className="text-arterial-crimson" />
          <span className="font-display font-extrabold text-xl tracking-tight text-primary-text">
            Life Link OS
          </span>
        </Link>

        {/* Current Active Workstation Breadcrumb */}
        <div className="hidden xl:flex items-center gap-2 border-l border-structural-line pl-3 font-mono text-xs text-secondary-text">
          <Activity className="w-3.5 h-3.5 text-laser-emerald" />
          <span className="text-primary-text font-bold uppercase tracking-wider">
            {currentWs ? currentWs.name : "Clinical Command Center"}
          </span>
        </div>
      </div>

      {/* Center Live Physiological Telemetry */}
      <div className="hidden 2xl:flex items-center gap-4 font-mono text-[11px] text-secondary-text bg-quartz/70 px-3 py-1 rounded-full border border-structural-line">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-laser-emerald" />
          Academic demo · v2.0.0
        </span>
        <span className="border-l border-structural-line pl-3 text-cryo-cobalt font-semibold">
          SIMULATED VAULT: 3.8°C
        </span>
        <span className="border-l border-structural-line pl-3 text-arterial-crimson font-semibold">
          SYNTHETIC DATA
        </span>
      </div>

      {/* Right User Deck & Actions */}
      <div className="flex items-center gap-3">
        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open command palette (Ctrl+K)"
          className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded bg-quartz border border-structural-line text-secondary-text hover:text-primary-text text-xs font-mono transition-colors cursor-pointer"
          title="Command Palette (Ctrl+K)"
        >
          <Command className="w-3.5 h-3.5 text-secondary-text" />
          <span className="font-body text-xs">Search</span>
          <kbd className="text-[10px] px-1 py-0.2 rounded bg-chamber border border-structural-line text-secondary-text">
            ⌘K
          </kbd>
        </button>

        {/* User Identity Pill */}
        {user && (
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="hidden md:inline font-body text-xs text-secondary-text font-medium">
              {user.name}
            </span>
            <StatusPill
              status="available"
              label={user.role.toUpperCase()}
              size="sm"
            />
          </div>
        )}

        {/* Logout Action */}
        <Button
          size="sm"
          variant="ghost"
          onClick={handleLogout}
          aria-label="Sign out"
          className="text-secondary-text hover:text-arterial-crimson text-xs min-h-[36px] px-2.5 font-body"
        >
          <LogOut className="w-3.5 h-3.5 sm:mr-1.5" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
