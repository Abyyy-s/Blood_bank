import React from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./useAuth";

export interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, isAuthenticated } = useAuth();
  const location = useLocation();

  // Sterile loading state while session verification completes
  if (status === "UNKNOWN") {
    return (
      <div className="min-h-screen bg-quartz flex flex-col items-center justify-center p-6 text-center select-none font-mono">
        <div className="w-8 h-8 rounded-full border-2 border-arterial-crimson border-t-transparent animate-spin mb-4" />
        <span className="text-xs uppercase tracking-wider text-secondary-text">
          Rehydrating Life Link Session...
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}
