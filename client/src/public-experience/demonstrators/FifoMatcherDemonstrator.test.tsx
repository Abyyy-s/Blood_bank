import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { FifoMatcherDemonstrator } from "./FifoMatcherDemonstrator";

describe("FifoMatcherDemonstrator Micro-Demonstrator", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders candidate inventory units and emergency requisition header", () => {
    render(<FifoMatcherDemonstrator />);
    expect(screen.getByText(/URGENT: METROPOLITAN TRAUMA ICU/i)).toBeInTheDocument();
    expect(screen.getByText("UN-2026-09144")).toBeInTheDocument();
    expect(screen.getByText("UN-2026-08990")).toBeInTheDocument();
    expect(screen.getByText("UN-2026-08832")).toBeInTheDocument();
  });

  it("executes deterministic FIFO match locking the oldest viable protagonist unit", async () => {
    render(<FifoMatcherDemonstrator />);
    const authButton = screen.getByRole("button", { name: /Authorize FIFO Match/i });

    act(() => {
      fireEvent.click(authButton);
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText(/UNIT UN-2026-08832 FIFO ALLOCATED/i)).toBeInTheDocument();
    expect(screen.getByText(/FIFO LOCKED/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Skipped \(Newer batch\)/i).length).toBe(2);
  });
});
