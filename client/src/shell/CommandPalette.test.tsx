import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { CommandPalette } from "./CommandPalette";

describe("CommandPalette Navigation Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders search input and authorized commands when open", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
      }),
    });

    const onClose = vi.fn();

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <CommandPalette isOpen={true} onClose={onClose} />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByPlaceholderText(/Type a command or search/i)).toBeInTheDocument();
    expect(screen.getByText("Open Donor Screening & Intake")).toBeInTheDocument();
    expect(screen.getByText("Logout of Life Link OS")).toBeInTheDocument();
  });

  it("filters commands on query input", async () => {
    global.fetch = vi.fn().mockResolvedValue({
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
            <CommandPalette isOpen={true} onClose={vi.fn()} />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    const input = screen.getByPlaceholderText(/Type a command or search/i);
    fireEvent.change(input, { target: { value: "Audit" } });

    expect(screen.getByText("Open Cryptographic Audit Ledger")).toBeInTheDocument();
    expect(screen.queryByText("Open Donor Screening & Intake")).not.toBeInTheDocument();
  });
});
