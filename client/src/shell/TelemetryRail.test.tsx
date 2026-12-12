import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TelemetryRail } from "./TelemetryRail";

describe("TelemetryRail Component Suite", () => {
  it("renders system heartbeat, cryo temp and security authority telemetry", () => {
    render(<TelemetryRail />);
    expect(screen.getByText(/HEMODYNAMIC PULSE/i)).toBeInTheDocument();
    expect(screen.getByText(/60 BPM \(1.0 Hz\)/i)).toBeInTheDocument();
    expect(screen.getByText(/CRYO VAULT TEMP/i)).toBeInTheDocument();
    expect(screen.getByText(/3.8°C NOMINAL/i)).toBeInTheDocument();
    expect(screen.getByText(/Flask REST Active/i)).toBeInTheDocument();
  });

  it("handles collapse and expand toggle button", () => {
    render(<TelemetryRail />);
    const collapseBtn = screen.getByRole("button", { name: /Collapse telemetry rail/i });
    fireEvent.click(collapseBtn);

    // Collapsed state hides text labels
    expect(screen.queryByText(/HEMODYNAMIC PULSE/i)).not.toBeInTheDocument();

    const expandBtn = screen.getByRole("button", { name: /Expand telemetry rail/i });
    fireEvent.click(expandBtn);

    expect(screen.getByText(/HEMODYNAMIC PULSE/i)).toBeInTheDocument();
  });
});
