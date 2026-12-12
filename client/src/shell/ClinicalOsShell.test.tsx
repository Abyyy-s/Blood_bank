import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { ClinicalOsShell } from "./ClinicalOsShell";

describe("ClinicalOsShell Master Shell Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders TopBar, TelemetryRail, WorkspaceNavigation and WorkspaceViewport", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "System Admin", role: "Admin", is_active: true },
      }),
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
    expect(screen.getAllByText(/Telemetry Rail/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Workstations (6)")).toBeInTheDocument();
    expect(screen.getByText(/All 6 Workstations Active/i)).toBeInTheDocument();
  });

  it("toggles command palette on Ctrl+K keydown", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "System Admin", role: "Admin", is_active: true },
      }),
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

    expect(screen.queryByPlaceholderText(/Type a command or search/i)).not.toBeInTheDocument();

    // Trigger Ctrl+K
    act(() => {
      fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    });

    expect(screen.getByPlaceholderText(/Type a command or search/i)).toBeInTheDocument();

    // Trigger Escape
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(screen.queryByPlaceholderText(/Type a command or search/i)).not.toBeInTheDocument();
  });
});
