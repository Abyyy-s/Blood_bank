import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { WorkspaceViewport } from "./WorkspaceViewport";

describe("WorkspaceViewport Viewport Container Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders command center overview and workstation header on /app", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 2, email: "staff@lifelink.com", name: "Staff Operator", role: "Staff", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app"]}>
          <AuthProvider>
            <WorkspaceViewport />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getAllByText("Clinical Command Center").length).toBeGreaterThan(0);
    expect(screen.getByText("Welcome, Staff Operator")).toBeInTheDocument();
    expect(screen.getByText("STAFF")).toBeInTheDocument();
    expect(screen.getByText(/All 4 Workstations Active/i)).toBeInTheDocument();
  });
});
