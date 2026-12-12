import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { InventoryVaultPage } from "./InventoryVaultPage";

describe("Workstation 3: Cryogenic Inventory Vault Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders stock matrix and serialized units table", async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: { id: 1, email: "admin@lifelink.com", name: "Admin Lead", role: "Admin", is_active: true },
          }),
        });
      }
      if (url.includes("/api/v1/inventory/summary")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            summary: [
              {
                blood_group: "O+",
                component_type: "Packed Red Blood Cells",
                available_count: 14,
                quarantined_count: 2,
                reserved_count: 1,
                expired_count: 0,
                total_units: 17,
              },
            ],
          }),
        });
      }
      if (url.includes("/api/v1/units")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 88,
                unit_barcode: "UN-2026-08832",
                donation_id: 12,
                blood_group: "O+",
                component_type: "Packed Red Blood Cells",
                volume_ml: 450,
                collection_date: "2026-08-20",
                expiry_date: "2026-09-24",
                status: "Available",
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
            <InventoryVaultPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Cryogenic Vault Matrix")).toBeInTheDocument();
    expect(screen.getByText("UN-2026-08832")).toBeInTheDocument();
    expect(screen.getByText("AVAILABLE")).toBeInTheDocument();
  });
});
