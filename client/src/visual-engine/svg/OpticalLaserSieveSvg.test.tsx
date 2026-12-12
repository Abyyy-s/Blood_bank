import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OpticalLaserSieveSvg } from "./OpticalLaserSieveSvg";

describe("OpticalLaserSieveSvg Component", () => {
  it("renders 5 pathogen channel labels and wavelength callouts", () => {
    render(<OpticalLaserSieveSvg />);
    expect(screen.getAllByText(/HIV 1\/2 CLIA/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/HBsAg CHEM/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/HCV Ab ELISA/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Treponema TPHA/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Plasmodium Ag/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText("450nm").length).toBeGreaterThan(0);
    expect(screen.getAllByText("532nm").length).toBeGreaterThan(0);
  });

  it("handles clicking on a gate to trigger onToggleGate", () => {
    const handleToggle = vi.fn();
    render(<OpticalLaserSieveSvg onToggleGate={handleToggle} />);
    const hivLabels = screen.getAllByText(/HIV 1\/2 CLIA/i);
    // Click the first one (inside the SVG group)
    fireEvent.click(hivLabels[0]!);
    expect(handleToggle).toHaveBeenCalledWith("hiv");
  });
});
