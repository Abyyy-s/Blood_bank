import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { DonorScreeningPage } from "./DonorScreeningPage";

describe("Workstation 1: Donor Screening & Intake Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders donor registry table and search filter", async () => {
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
      if (url.includes("/api/v1/donors")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 101,
                name: "Eleanor Vance",
                age: 28,
                gender: "Female",
                blood_group: "O-",
                phone: "+1-555-0101",
                total_donations: 4,
                is_active: true,
                created_at: "2026-08-20",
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
            <DonorScreeningPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByPlaceholderText(/Search donor by name, phone/i)).toBeInTheDocument();
    expect(screen.getByText("Eleanor Vance")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Register New Donor/i })).toBeInTheDocument();
  });
});
