import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { TopBar } from "./TopBar";

describe("TopBar Clinical Shell Header Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Life Link OS brand and user role badge", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin Lead", role: "Admin", is_active: true },
      }),
    });

    const onOpenPalette = vi.fn();
    const onToggleMobile = vi.fn();

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app/donors"]}>
          <AuthProvider>
            <TopBar
              onOpenCommandPalette={onOpenPalette}
              isMobileNavOpen={false}
              onToggleMobileNav={onToggleMobile}
            />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("Life Link OS")).toBeInTheDocument();
    expect(screen.getByText("Admin Lead")).toBeInTheDocument();
    expect(screen.getByText("ADMIN")).toBeInTheDocument();
    expect(screen.getByText("Donor Screening & Intake")).toBeInTheDocument();
  });

  it("triggers command palette callback on button click", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin Lead", role: "Admin", is_active: true },
      }),
    });

    const onOpenPalette = vi.fn();

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app"]}>
          <AuthProvider>
            <TopBar
              onOpenCommandPalette={onOpenPalette}
              isMobileNavOpen={false}
              onToggleMobileNav={vi.fn()}
            />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    const paletteBtn = screen.getByRole("button", { name: /Open command palette/i });
    fireEvent.click(paletteBtn);
    expect(onOpenPalette).toHaveBeenCalledTimes(1);
  });
});
