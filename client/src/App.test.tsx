import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { App } from "./App";

describe("Life Link App Root", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "No session" }),
    });
  });

  it("renders the public scrollytelling experience as root", async () => {
    await act(async () => {
      render(<App />);
    });
    expect(screen.getByText(/STAGE 1\/8/i)).toBeInTheDocument();
    expect(screen.getByText(/Blood is a perishable biological asset/i)).toBeInTheDocument();
  });
});
