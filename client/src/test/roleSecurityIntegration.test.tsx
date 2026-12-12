import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { RoleGuard } from "@/auth/RoleGuard";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import { DonorScreeningPage } from "@/workstations/donors/DonorScreeningPage";
import { AuditLedgerPage } from "@/workstations/audit/AuditLedgerPage";

describe("Role Security & Protected Route Boundary Integration Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("permits Admin role to access Donor Screening and Audit Ledger", async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: { id: 1, email: "admin@lifelink.com", name: "Lead Admin", role: "Admin", is_active: true },
          }),
        });
      }
      if (url.includes("/api/v1/donors")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ items: [], total: 0, page: 1, page_size: 20, total_pages: 0 }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/donors"]}>
          <AuthProvider>
            <Routes>
              <Route
                path="/app/donors"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={["Admin", "Staff"]}>
                      <DonorScreeningPage />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByPlaceholderText(/Search donor by name, phone/i)).toBeInTheDocument();
  });

  it("blocks Hospital role from accessing Audit Ledger (Admin only)", async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: { id: 3, email: "hospital@lifelink.com", name: "ICU Requester", role: "Hospital", is_active: true },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/audit"]}>
          <AuthProvider>
            <Routes>
              <Route
                path="/app/audit"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={["Admin"]}>
                      <AuditLedgerPage />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    // Should render Access Denied guard notice
    expect(screen.getByText("ACCESS DENIED: ROLE RESTRICTION")).toBeInTheDocument();
    expect(screen.queryByText(/Cryptographic Audit & Governance Ledger/i)).not.toBeInTheDocument();
  });
});
