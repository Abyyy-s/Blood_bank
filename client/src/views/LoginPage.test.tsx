import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";
import { LoginPage } from "./LoginPage";

describe("LoginPage View Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders 1-Click Role Gateway buttons and manual credential fields", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "No session" }),
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByRole("button", { name: /Administrator/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Phlebotomy \/ Lab/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ICU Requester/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email Address/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("••••••••••••")).toBeInTheDocument();
  });

  it("handles 1-Click Role Gateway button click", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: "No session" }),
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        message: "Login successful",
        user: { id: 1, email: "admin@lifelink.com", name: "System Admin", role: "Admin", is_active: true },
        csrf_token: "csrf_test_abc",
      }),
    });

    const adminBtn = screen.getByRole("button", { name: /Administrator/i });
    await act(async () => {
      fireEvent.click(adminBtn);
    });

    expect(global.fetch).toHaveBeenCalledWith("/api/v1/auth/login", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        email: "admin@lifelink.com",
        password: "admin123",
        role: "Admin",
      }),
    }));
  });

  it("shows validation error on empty manual form submission", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "No session" }),
    });

    await act(async () => {
      render(
        <MemoryRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    const submitBtn = screen.getByRole("button", { name: /Authorize Gate Login/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(screen.getByText("Email address is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
  });
});
