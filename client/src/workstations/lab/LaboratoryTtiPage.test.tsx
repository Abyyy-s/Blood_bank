import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { LaboratoryTtiPage } from "./LaboratoryTtiPage";

describe("Workstation 2: Laboratory TTI Clearance Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders 5-pathogen clearance monitor and assays queue", async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/api/v1/auth/me")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: { id: 2, email: "staff@lifelink.com", name: "Lab Lead", role: "Staff", is_active: true },
          }),
        });
      }
      if (url.includes("/api/v1/lab/tests")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 501,
                donation_id: 12,
                donor_id: 34,
                donor_name: "Marcus Vance",
                hiv_status: "Negative",
                hbv_status: "Negative",
                hcv_status: "Negative",
                syphilis_status: "Negative",
                malaria_status: "Negative",
                confirmatory_blood_group: "A+",
                overall_tti_status: "Passed",
                test_date: "2026-08-25",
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
            <LaboratoryTtiPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText(/Spectrophotometric Pathogen Clearance/i)).toBeInTheDocument();
    expect(screen.getByText("TTI-501")).toBeInTheDocument();
    expect(screen.getByText("PASSED")).toBeInTheDocument();
  });
});
