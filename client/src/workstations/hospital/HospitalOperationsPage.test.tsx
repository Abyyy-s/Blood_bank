import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { HospitalOperationsPage } from "./HospitalOperationsPage";

describe("Workstation 5: Hospital Operations & Dispatch Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders hospital requisitions and cold-chain transit tracker", async () => {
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
      if (url.includes("/api/v1/requests")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 402,
                hospital_id: 3,
                hospital_name: "St. Jude ICU",
                blood_group: "AB+",
                component_type: "Platelets",
                quantity_units: 2,
                quantity_allocated: 2,
                urgency_level: "Urgent",
                status: "Dispatched",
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
            <HospitalOperationsPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText(/Hospital Operations & Dispatch Terminal/i)).toBeInTheDocument();
    expect(screen.getByText("REQ-402")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Create ICU Blood Requisition/i })).toBeInTheDocument();
  });
});
