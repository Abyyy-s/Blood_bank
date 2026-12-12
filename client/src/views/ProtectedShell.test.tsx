import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { ProtectedShell } from "./ProtectedShell";

describe("ProtectedShell View Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders authenticated user details and active session telemetry", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 7, email: "staff@lifelink.com", name: "Sarah Connor", role: "Staff", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <ProtectedShell />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText(/Welcome, Sarah Connor/i)).toBeInTheDocument();
    expect(screen.getByText("#7")).toBeInTheDocument();
    expect(screen.getAllByText(/STAFF/i).length).toBeGreaterThan(0);
  });

  it("handles logout button trigger", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <ProtectedShell />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ message: "Logged out" }),
    });

    const logoutBtn = screen.getByRole("button", { name: /Logout/i });
    await act(async () => {
      fireEvent.click(logoutBtn);
    });

    expect(global.fetch).toHaveBeenCalledWith("/api/v1/auth/logout", expect.objectContaining({
      method: "POST",
    }));
  });
});
