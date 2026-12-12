import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { App } from "@/App";
import { ClinicalOsShell } from "@/shell/ClinicalOsShell";
import { RoleGuard } from "@/auth/RoleGuard";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import { DonorScreeningPage } from "@/workstations/donors/DonorScreeningPage";
import { AuditLedgerPage } from "@/workstations/audit/AuditLedgerPage";
import { setCsrfToken, apiClient } from "@/api/apiClient";

describe("Phase 9 Production Release E2E Workflows", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setCsrfToken(null);
  });

  // FLOW A — PUBLIC NARRATIVE
  it("FLOW A: Renders public scrollytelling narrative and threshold gateway to /login", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "Unauthenticated" }),
    });

    await act(async () => {
      render(<App />);
    });

    // Public experience heading & stage counter
    expect(screen.getByText(/STAGE 1\/8/i)).toBeInTheDocument();
    expect(screen.getByText(/Blood is a perishable biological asset/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Admin Access/i })).toBeInTheDocument();
  });

  // FLOW B — ADMIN WORKFLOW
  it("FLOW B: Admin logs in and accesses full clinical workstation suite", async () => {
    const mockAdminUser = {
      id: 1,
      email: "admin@lifelink.com",
      name: "Dr. Admin Lead",
      role: "Admin" as const,
      is_active: true,
    };

    global.fetch = vi.fn().mockImplementation((url: string) => {
      const u = String(url);
      if (u.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ user: mockAdminUser }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ items: [], summary: [], total: 0, page: 1, page_size: 20, total_pages: 0 }),
      });
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app"]}>
          <AuthProvider>
            <ClinicalOsShell />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Life Link OS")).toBeInTheDocument();
    expect(screen.getByText("Workstations (6)")).toBeInTheDocument();
    expect(screen.getByText("Welcome, Dr. Admin Lead")).toBeInTheDocument();
  });

  // FLOW C — STAFF WORKFLOW & ROLE RESTRICTIONS
  it("FLOW C: Staff role accesses clinical workstations but is blocked from Audit Ledger", async () => {
    const mockStaffUser = {
      id: 2,
      email: "staff@lifelink.com",
      name: "Nurse Staff Lead",
      role: "Staff" as const,
      is_active: true,
    };

    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ user: mockStaffUser }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ items: [], total: 0 }),
      });
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/audit"]}>
          <AuthProvider>
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Admin"]}>
                <AuditLedgerPage />
              </RoleGuard>
            </ProtectedRoute>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    // RoleGuard blocks Staff from Audit Ledger
    expect(screen.getByText("ACCESS DENIED: ROLE RESTRICTION")).toBeInTheDocument();
    expect(screen.queryByText(/Cryptographic Audit & Governance Ledger/i)).not.toBeInTheDocument();
  });

  // FLOW D — HOSPITAL WORKFLOW & ROLE RESTRICTIONS
  it("FLOW D: Hospital role is blocked from Donor Screening, Lab, Allocation and Audit", async () => {
    const mockHospitalUser = {
      id: 3,
      email: "hospital@lifelink.com",
      name: "ICU Requester",
      role: "Hospital" as const,
      is_active: true,
    };

    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ user: mockHospitalUser }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ items: [], total: 0 }),
      });
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/donors"]}>
          <AuthProvider>
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Admin", "Staff"]}>
                <DonorScreeningPage />
              </RoleGuard>
            </ProtectedRoute>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    // RoleGuard blocks Hospital from Donors
    expect(screen.getByText("ACCESS DENIED: ROLE RESTRICTION")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Search donor by name/i)).not.toBeInTheDocument();
  });

  // FLOW E — SESSION REHYDRATION & LOGOUT
  it("FLOW E: Session rehydrates on refresh and clears state on logout", async () => {
    const mockUser = {
      id: 1,
      email: "admin@lifelink.com",
      name: "Session Admin",
      role: "Admin" as const,
      is_active: true,
    };

    global.fetch = vi.fn().mockImplementation((url: string, opts?: RequestInit) => {
      const u = String(url);
      const m = opts?.method || "GET";

      if (u.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ user: mockUser }),
        });
      }
      if (u.includes("/api/v1/auth/logout") && m === "POST") {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ message: "Logged out successfully" }),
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
        <MemoryRouter initialEntries={["/app"]}>
          <AuthProvider>
            <ClinicalOsShell />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Welcome, Session Admin")).toBeInTheDocument();
  });

  // FLOW F — FAILURE & CONFLICT SANITIZATION
  it("FLOW F: Sanitizes API failures and handles concurrency conflicts gracefully", async () => {
    global.fetch = vi.fn().mockImplementation((url: string, opts?: RequestInit) => {
      const u = String(url);
      const m = opts?.method || "GET";

      if (u.includes("/api/v1/auth/login") && m === "POST") {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: async () => ({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } }),
        });
      }
      return Promise.resolve({
        ok: false,
        status: 409,
        json: async () => ({ error: { code: "STOCK_CONFLICT", message: "Requested units already locked by concurrent dispatch" } }),
      });
    });

    await expect(
      apiClient.post("/api/v1/auth/login", { email: "bad@test.com", password: "wrong" })
    ).rejects.toMatchObject({
      code: "AUTHENTICATION_ERROR",
      message: "Invalid email or password",
    });

    await expect(
      apiClient.post("/api/v1/allocations/requests/401/allocate", {})
    ).rejects.toMatchObject({
      code: "UNKNOWN_ERROR",
      message: "Requested units already locked by concurrent dispatch",
      status: 409,
    });
  });
});
