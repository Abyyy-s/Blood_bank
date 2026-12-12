import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ColdChainProbeDemonstrator } from "./ColdChainProbeDemonstrator";

describe("ColdChainProbeDemonstrator Micro-Demonstrator", () => {
  it("renders with nominal compliant temperature of 3.8°C", () => {
    render(<ColdChainProbeDemonstrator />);
    expect(screen.getByText("3.8")).toBeInTheDocument();
    expect(screen.getByText(/COMPLIANT/i)).toBeInTheDocument();
  });

  it("handles thermal breach perturbation button", () => {
    render(<ColdChainProbeDemonstrator />);
    const breachBtn = screen.getByRole("button", { name: /Breach \(\+8.5°C\)/i });
    fireEvent.click(breachBtn);

    expect(screen.getByText("8.5")).toBeInTheDocument();
    expect(screen.getByText(/THERMAL BREACH/i)).toBeInTheDocument();
  });

  it("handles freezing temperature perturbation button", () => {
    render(<ColdChainProbeDemonstrator />);
    const freezeBtn = screen.getByRole("button", { name: /Freeze \(-0.5°C\)/i });
    fireEvent.click(freezeBtn);

    expect(screen.getByText("-0.5")).toBeInTheDocument();
    expect(screen.getByText(/FREEZING RISK/i)).toBeInTheDocument();
  });
});
