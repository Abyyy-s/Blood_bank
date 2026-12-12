import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { FifoAllocationPage } from "./FifoAllocationPage";

describe("Workstation 4: Deterministic FIFO Allocation Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders requisitions queue and allocation console", async () => {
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
      if (url.includes("/api/v1/requests")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 401,
                hospital_id: 2,
                hospital_name: "Metropolis Trauma Center",
                blood_group: "O-",
                component_type: "Packed Red Blood Cells",
                quantity_units: 4,
                quantity_allocated: 0,
                urgency_level: "Emergency",
                status: "Approved",
                request_date: "2026-08-26",
              },
            ],
            total: 1,
            page: 1,
            page_size: 20,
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
            <FifoAllocationPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Deterministic FIFO Allocator")).toBeInTheDocument();
    expect(screen.getByText("REQ-401")).toBeInTheDocument();
    expect(screen.getByText("Metropolis Trauma Center")).toBeInTheDocument();
  });
});
