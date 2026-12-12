import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusPill } from "./StatusPill";

describe("StatusPill Primitive", () => {
  it("renders with default accessible label for available status", () => {
    render(<StatusPill status="available" />);
    const pill = screen.getByRole("status");
    expect(pill).toHaveTextContent(/AVAILABLE \/ CLEARED/i);
    expect(pill).toHaveClass("text-laser-emerald");
  });

  it("renders custom label when provided", () => {
    render(<StatusPill status="quarantined" label="TTI QUARANTINE" />);
    const pill = screen.getByRole("status");
    expect(pill).toHaveTextContent(/TTI QUARANTINE/i);
    expect(pill).toHaveClass("text-serum-amber");
  });

  it("renders cryo transit state", () => {
    render(<StatusPill status="cryo" />);
    const pill = screen.getByRole("status");
    expect(pill).toHaveTextContent(/CRYO IN TRANSIT/i);
    expect(pill).toHaveClass("text-cryo-cobalt");
  });
});
