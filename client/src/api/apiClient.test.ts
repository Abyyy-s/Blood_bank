import { describe, it, expect, vi, beforeEach } from "vitest";
import { apiClient, setCsrfToken, getCsrfToken } from "./apiClient";
import { NormalizedApiError } from "@/auth/types";

describe("apiClient HTTP Client Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setCsrfToken(null);
  });

  it("manages in-memory CSRF tokens without localStorage", () => {
    expect(getCsrfToken()).toBeNull();
    setCsrfToken("csrf_token_test_123");
    expect(getCsrfToken()).toBe("csrf_token_test_123");
  });

  it("attaches X-CSRF-Token and credentials on POST mutations", async () => {
    setCsrfToken("token_xyz_888");

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    global.fetch = mockFetch;

    const res = await apiClient<{ success: boolean }>("/api/v1/test", {
      method: "POST",
      body: { name: "test" },
    });

    expect(res.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith("/api/v1/test", expect.objectContaining({
      method: "POST",
      credentials: "include",
      headers: expect.objectContaining({
        "X-CSRF-Token": "token_xyz_888",
        "Content-Type": "application/json",
      }),
    }));
  });

  it("normalizes 401 authentication errors correctly", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        error: { code: "AUTHENTICATION_REQUIRED", message: "Session expired" },
      }),
    });

    await expect(apiClient("/api/v1/auth/me")).rejects.toThrow(NormalizedApiError);
    await expect(apiClient("/api/v1/auth/me")).rejects.toMatchObject({
      code: "AUTHENTICATION_ERROR",
      status: 401,
      message: "Session expired",
    });
  });

  it("normalizes network failures to NETWORK_ERROR", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Failed to fetch"));

    await expect(apiClient("/api/v1/data")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      message: "Unable to reach Life Link server. Check network connectivity.",
    });
  });
});
