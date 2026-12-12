import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { RoleGuard } from "./auth/RoleGuard";
import { PublicExperiencePage } from "./public-experience/PublicExperiencePage";
import { LoginPage } from "./views/LoginPage";
import { ClinicalOsShell } from "./shell/ClinicalOsShell";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { Toaster } from "sonner";
import { Activity } from "lucide-react";

// Route-level code splitting for the 6 clinical workstations
const DonorScreeningPage = lazy(() =>
  import("./workstations/donors/DonorScreeningPage").then((m) => ({
    default: m.DonorScreeningPage,
  }))
);
const LaboratoryTtiPage = lazy(() =>
  import("./workstations/lab/LaboratoryTtiPage").then((m) => ({
    default: m.LaboratoryTtiPage,
  }))
);
const InventoryVaultPage = lazy(() =>
  import("./workstations/inventory/InventoryVaultPage").then((m) => ({
    default: m.InventoryVaultPage,
  }))
);
const FifoAllocationPage = lazy(() =>
  import("./workstations/allocate/FifoAllocationPage").then((m) => ({
    default: m.FifoAllocationPage,
  }))
);
const HospitalOperationsPage = lazy(() =>
  import("./workstations/hospital/HospitalOperationsPage").then((m) => ({
    default: m.HospitalOperationsPage,
  }))
);
const AuditLedgerPage = lazy(() =>
  import("./workstations/audit/AuditLedgerPage").then((m) => ({
    default: m.AuditLedgerPage,
  }))
);

function ClinicalSuspenseFallback() {
  return (
    <div
      role="status"
      aria-label="Loading clinical workstation"
      className="p-12 text-center text-secondary-text font-mono text-xs flex items-center justify-center gap-3 animate-pulse"
    >
      <Activity className="w-4 h-4 text-arterial-crimson" />
      <span>INITIALIZING CLINICAL WORKSTATION TELEMETRY...</span>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary fallbackTitle="APPLICATION SYSTEM FAULT">
          {/* Single Root Toaster adhering to ask-sonner guidelines */}
          <Toaster
            theme="light"
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#ffffff",
                border: "1px solid #dedbd8",
                color: "#241f21",
                fontFamily: "Manrope Variable, sans-serif",
              },
            }}
          />

          <Suspense fallback={<ClinicalSuspenseFallback />}>
            <Routes>
              {/* Public Scrollytelling Experience */}
              <Route path="/" element={<PublicExperiencePage />} />

              {/* Operational Authentication Gateway */}
              <Route path="/login" element={<LoginPage />} />

              {/* Protected Clinical OS Shell Boundary */}
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <ClinicalOsShell />
                  </ProtectedRoute>
                }
              >
                {/* Workstation 1: Donor Screening & Intake */}
                <Route
                  path="donors"
                  element={
                    <RoleGuard allowedRoles={["Admin", "Staff"]}>
                      <DonorScreeningPage />
                    </RoleGuard>
                  }
                />

                {/* Workstation 2: Laboratory TTI Clearance */}
                <Route
                  path="lab"
                  element={
                    <RoleGuard allowedRoles={["Admin", "Staff"]}>
                      <LaboratoryTtiPage />
                    </RoleGuard>
                  }
                />

                {/* Workstation 3: Cryogenic Inventory Vault */}
                <Route
                  path="inventory"
                  element={
                    <RoleGuard allowedRoles={["Admin", "Staff", "Hospital"]}>
                      <InventoryVaultPage />
                    </RoleGuard>
                  }
                />

                {/* Workstation 4: Deterministic FIFO Allocation */}
                <Route
                  path="allocate"
                  element={
                    <RoleGuard allowedRoles={["Admin", "Staff"]}>
                      <FifoAllocationPage />
                    </RoleGuard>
                  }
                />

                {/* Workstation 5: Hospital Operations & Dispatch */}
                <Route
                  path="hospital"
                  element={
                    <RoleGuard allowedRoles={["Admin", "Hospital"]}>
                      <HospitalOperationsPage />
                    </RoleGuard>
                  }
                />

                {/* Workstation 6: Cryptographic Audit Ledger */}
                <Route
                  path="audit"
                  element={
                    <RoleGuard allowedRoles={["Admin"]}>
                      <AuditLedgerPage />
                    </RoleGuard>
                  }
                />
              </Route>

              {/* Catch-all redirect to public experience */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}
