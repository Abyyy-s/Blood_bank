import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { TtiSieveDemonstrator } from "./TtiSieveDemonstrator";

describe("TtiSieveDemonstrator Micro-Demonstrator", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders with 5 optical pathogen channels", () => {
    render(<TtiSieveDemonstrator />);
    expect(screen.getByText(/HIV 1\/2 CLIA/i)).toBeInTheDocument();
    expect(screen.getByText(/HBsAg CHEM/i)).toBeInTheDocument();
    expect(screen.getByText(/HCV Ab ELISA/i)).toBeInTheDocument();
    expect(screen.getByText(/Treponema TPHA/i)).toBeInTheDocument();
    expect(screen.getByText(/Plasmodium Ag/i)).toBeInTheDocument();
  });

  it("simulates 5-gate clearance and releases unit as Available", async () => {
    render(<TtiSieveDemonstrator />);
    const passButton = screen.getByRole("button", { name: /Simulate 5-Gate Pass/i });

    act(() => {
      fireEvent.click(passButton);
    });

    // Advance fake timers through all 5 gate scans
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText(/5-GATE PASS \/ RELEASED/i)).toBeInTheDocument();
  });

  it("simulates contaminant finding and locks unit in Quarantine", async () => {
    render(<TtiSieveDemonstrator />);
    const failButton = screen.getByRole("button", { name: /Simulate Contaminant/i });

    act(() => {
      fireEvent.click(failButton);
    });

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText(/QUARANTINE LOCKOUT \(HCV\+\)/i)).toBeInTheDocument();
  });
});
