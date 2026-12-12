import React from "react";
import { useAuth } from "./useAuth";
import { UserRole } from "./types";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useNavigate } from "react-router";

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="p-8 max-w-xl mx-auto my-12 rounded-lg border border-arterial-crimson/40 bg-chamber text-primary-text space-y-4 font-mono text-xs select-none">
        <div className="flex items-center gap-2 text-arterial-crimson font-bold text-sm">
          <ShieldAlert className="w-5 h-5" />
          <span>ACCESS DENIED: ROLE RESTRICTION</span>
        </div>
        <p className="font-body text-secondary-text text-sm leading-relaxed">
          Your current session role (<span className="text-primary-text font-mono font-semibold">{user?.role || "UNKNOWN"}</span>) does not possess authorization for this clinical workstation.
        </p>
        <div className="pt-2">
          <Button variant="secondary" size="sm" onClick={() => navigate("/app")}>
            Return to Workstation Index
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
