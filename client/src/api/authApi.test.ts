import { describe, it, expect, vi, beforeEach } from "vitest";
import { loginApi, logoutApi, getMeApi } from "./authApi";
import { getCsrfToken } from "./apiClient";

describe("authApi Endpoints Consumer Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("handles loginApi and stores returned csrf_token in memory", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        message: "Login successful",
        user: { id: 1, email: "admin@lifelink.com", name: "Admin", role: "Admin", is_active: true },
        csrf_token: "csrf_live_abc123",
      }),
    });

    const res = await loginApi({ email: "admin@lifelink.com", password: "password123" });
    expect(res.user.email).toBe("admin@lifelink.com");
    expect(getCsrfToken()).toBe("csrf_live_abc123");
  });

  it("handles logoutApi and resets memory csrf token", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ message: "Logged out successfully" }),
    });

    const res = await logoutApi();
    expect(res.message).toBe("Logged out successfully");
    expect(getCsrfToken()).toBeNull();
  });

  it("handles getMeApi for active session", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: { id: 2, email: "staff@lifelink.com", name: "Staff User", role: "Staff", is_active: true },
      }),
    });

    const res = await getMeApi();
    expect(res.user.role).toBe("Staff");
  });
});
