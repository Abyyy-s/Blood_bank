import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { WorkspaceNavigation } from "./WorkspaceNavigation";

describe("WorkspaceNavigation Role-Aware Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders all 6 workstations for Admin role", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/donors"]}>
          <AuthProvider>
            <WorkspaceNavigation />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Workstations (6)")).toBeInTheDocument();
    expect(screen.getByText("Donor Screening & Intake")).toBeInTheDocument();
    expect(screen.getByText("Laboratory TTI Clearance")).toBeInTheDocument();
    expect(screen.getByText("Cryogenic Vault Matrix")).toBeInTheDocument();
    expect(screen.getByText("Deterministic FIFO Allocator")).toBeInTheDocument();
    expect(screen.getByText("Hospital Requisitions & Dispatch")).toBeInTheDocument();
    expect(screen.getByText("Cryptographic Audit Ledger")).toBeInTheDocument();
  });

  it("filters workstations for Hospital role to authorized scopes", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 3, email: "hospital@lifelink.com", name: "ICU Lead", role: "Hospital", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/hospital"]}>
          <AuthProvider>
            <WorkspaceNavigation />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Workstations (2)")).toBeInTheDocument();
    expect(screen.getByText("Cryogenic Vault Matrix")).toBeInTheDocument();
    expect(screen.getByText("Hospital Requisitions & Dispatch")).toBeInTheDocument();
    expect(screen.queryByText("Cryptographic Audit Ledger")).not.toBeInTheDocument();
  });
});
