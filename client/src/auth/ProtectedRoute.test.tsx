import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { AuthProvider } from "./AuthContext";
import { ProtectedRoute } from "./ProtectedRoute";

describe("ProtectedRoute Guard Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects unauthenticated users to /login", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "Unauthorized" }),
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app"]}>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<div>LOGIN_PAGE_RENDERED</div>} />
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <div>PROTECTED_CONTENT</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("LOGIN_PAGE_RENDERED")).toBeInTheDocument();
    expect(screen.queryByText("PROTECTED_CONTENT")).not.toBeInTheDocument();
  });

  it("allows authenticated users to access protected content", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <MemoryRouter initialEntries={["/app"]}>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<div>LOGIN_PAGE_RENDERED</div>} />
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <div>PROTECTED_CONTENT</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(screen.getByText("PROTECTED_CONTENT")).toBeInTheDocument();
    expect(screen.queryByText("LOGIN_PAGE_RENDERED")).not.toBeInTheDocument();
  });
});
