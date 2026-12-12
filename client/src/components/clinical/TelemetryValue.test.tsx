import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TelemetryValue } from "./TelemetryValue";

describe("TelemetryValue Clinical Primitive", () => {
  it("renders label, value, and unit correctly", () => {
    render(
      <TelemetryValue
        label="Storage Temperature"
        value="3.8"
        unit="°C"
        subtext="Within Safe Range"
        status="cryo"
      />
    );
    expect(screen.getByText(/Storage Temperature/i)).toBeInTheDocument();
    expect(screen.getByText("3.8")).toBeInTheDocument();
    expect(screen.getByText("°C")).toBeInTheDocument();
    expect(screen.getByText(/Within Safe Range/i)).toBeInTheDocument();
  });

  it("applies status color formatting to numbers", () => {
    render(<TelemetryValue label="Pulse" value="60" status="nominal" />);
    const valueEl = screen.getByText("60");
    expect(valueEl).toHaveClass("text-laser-emerald");
  });
});
