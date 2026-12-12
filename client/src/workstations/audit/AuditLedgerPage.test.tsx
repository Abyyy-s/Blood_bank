import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { AuditLedgerPage } from "./AuditLedgerPage";

describe("Workstation 6: Cryptographic Audit Ledger Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders audit event stream and action filter", async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: { id: 1, email: "admin@lifelink.com", name: "Security Officer", role: "Admin", is_active: true },
          }),
        });
      }
      if (url.includes("/api/v1/audit")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 991,
                user_id: 1,
                user_email: "admin@lifelink.com",
                action: "ALLOCATE_REQUEST",
                entity_type: "Requisition",
                entity_id: "401",
                details: { allocated_units: ["UN-2026-08832"] },
                timestamp: "2026-08-26 09:30:00",
              },
            ],
            total: 1,
            page: 1,
            page_size: 25,
            total_pages: 1,
          }),
        });
      }
      return Promise.reject(new Error("Unknown route"));
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <AuditLedgerPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText(/Cryptographic Audit & Governance Ledger/i)).toBeInTheDocument();
    expect(screen.getAllByText("ALLOCATE_REQUEST").length).toBeGreaterThan(0);
    expect(screen.getByText("#991")).toBeInTheDocument();
  });
});
