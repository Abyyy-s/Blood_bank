import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FluidConduitCanvas } from "./FluidConduitCanvas";

describe("FluidConduitCanvas Component", () => {
  it("renders with proper accessible region role and label", () => {
    render(<FluidConduitCanvas />);
    const region = screen.getByRole("region", {
      name: /Microfluidic Hemodynamic Conduit Simulation/i,
    });
    expect(region).toBeInTheDocument();
  });
});
