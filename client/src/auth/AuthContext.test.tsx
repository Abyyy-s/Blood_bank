import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { AuthProvider } from "./AuthContext";
import { useAuth } from "./useAuth";

function DiagnosticConsumer() {
  const { status, user, login, logout, isAuthenticated } = useAuth();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="authenticated">{isAuthenticated ? "YES" : "NO"}</span>
      <span data-testid="user">{user?.email || "NONE"}</span>
      <button
        onClick={() => login({ email: "admin@lifelink.com", password: "password123" })}
      >
        Trigger Login
      </button>
      <button onClick={() => logout()}>Trigger Logout</button>
    </div>
  );
}

describe("AuthContext State Machine Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("rehydrates session on initial mount", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
      }),
    });

    await act(async () => {
      render(
        <AuthProvider>
          <DiagnosticConsumer />
        </AuthProvider>
      );
    });

    expect(screen.getByTestId("status").textContent).toBe("AUTHENTICATED");
    expect(screen.getByTestId("authenticated").textContent).toBe("YES");
    expect(screen.getByTestId("user").textContent).toBe("admin@lifelink.com");
  });

  it("transitions to UNAUTHENTICATED when getMe returns 401", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "Authentication required" }),
    });

    await act(async () => {
      render(
        <AuthProvider>
          <DiagnosticConsumer />
        </AuthProvider>
      );
    });

    expect(screen.getByTestId("status").textContent).toBe("UNAUTHENTICATED");
    expect(screen.getByTestId("authenticated").textContent).toBe("NO");
    expect(screen.getByTestId("user").textContent).toBe("NONE");
  });

  it("handles login mutation and logout clearing", async () => {
    // Initial mount unauthenticated
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: "No session" }),
    });

    await act(async () => {
      render(
        <AuthProvider>
          <DiagnosticConsumer />
        </AuthProvider>
      );
    });

    expect(screen.getByTestId("status").textContent).toBe("UNAUTHENTICATED");

    // Mock successful login
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        message: "Login successful",
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
        csrf_token: "token_123",
      }),
    });

    await act(async () => {
      screen.getByText("Trigger Login").click();
    });

    expect(screen.getByTestId("status").textContent).toBe("AUTHENTICATED");
    expect(screen.getByTestId("user").textContent).toBe("admin@lifelink.com");

    // Mock logout
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ message: "Logged out" }),
    });

    await act(async () => {
      screen.getByText("Trigger Logout").click();
    });

    expect(screen.getByTestId("status").textContent).toBe("UNAUTHENTICATED");
    expect(screen.getByTestId("user").textContent).toBe("NONE");
  });
});
