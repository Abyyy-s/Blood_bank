import { useAuth } from "@/auth/useAuth";
import { getAuthorizedWorkstations } from "./workstations";
import { Link, useLocation } from "react-router";
import { cn } from "@/lib/cn";

export interface WorkspaceNavigationProps {
  onNavigate?: () => void;
  className?: string;
}

export function WorkspaceNavigation({ onNavigate, className }: WorkspaceNavigationProps) {
  const { user } = useAuth();
  const location = useLocation();

  const authorizedWs = getAuthorizedWorkstations(user?.role);

  return (
    <nav
      aria-label="Clinical Workstations"
      className={cn("bg-chamber border-r border-structural-line p-3 sm:p-4 space-y-4 select-none", className)}
    >
      <div className="text-[10px] text-secondary-text font-mono uppercase tracking-wider font-semibold px-2">
        Workstations ({authorizedWs.length})
      </div>

      <div className="space-y-1">
        {authorizedWs.map((ws) => {
          const isActive = location.pathname.startsWith(ws.path);
          const Icon = ws.icon;

          return (
            <Link
              key={ws.id}
              aria-current={isActive ? "page" : undefined}
              to={ws.path}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between p-2.5 rounded-lg border transition-all duration-150 min-h-[44px] group",
                isActive
                  ? "border-arterial-crimson/80 bg-arterial-crimson/10 text-primary-text font-bold shadow-sm"
                  : "border-transparent text-secondary-text hover:text-primary-text hover:bg-quartz/60 hover:border-structural-line"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "shrink-0 w-7 h-7 rounded flex items-center justify-center transition-colors",
                  isActive ? "bg-arterial-crimson text-white" : "bg-quartz border border-structural-line text-secondary-text group-hover:text-primary-text"
                )}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="font-body text-xs font-medium tracking-tight">
                  {ws.name}
                </div>
              </div>

              <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] font-mono rounded bg-quartz border border-structural-line text-secondary-text group-hover:text-primary-text">
                {ws.shortcutIndex}
              </kbd>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
