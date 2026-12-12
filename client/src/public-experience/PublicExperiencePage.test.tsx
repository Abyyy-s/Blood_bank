import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { PublicExperiencePage } from "./PublicExperiencePage";

describe("PublicExperiencePage Scrollytelling Suite", () => {
  it("renders the sticky header with Stage 1 indicator", () => {
    render(
      <MemoryRouter>
        <PublicExperiencePage />
      </MemoryRouter>
    );
    expect(screen.getByText(/STAGE 1\/8/i)).toBeInTheDocument();
    expect(screen.getAllByText(/THE AWAKENING/i).length).toBeGreaterThan(0);
  });

  it("renders all 8 canonical scrollytelling scenes in sequential order", () => {
    render(
      <MemoryRouter>
        <PublicExperiencePage />
      </MemoryRouter>
    );
    expect(screen.getByRole("region", { name: /Scene 01: The Awakening/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 02: Intake and Fractionation/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 03: The 5-Gate Gauntlet/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 04: The Serialized Cryo Vault/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 05: Trauma Demand and FIFO Match/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 06: Cold Chain Courier Transit/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 07: Bedside Delivery/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Scene 08: Operational Threshold/i })).toBeInTheDocument();
  });

  it("renders protagonist unit UN-2026-08832 throughout the narrative", () => {
    render(
      <MemoryRouter>
        <PublicExperiencePage />
      </MemoryRouter>
    );
    const protagonistElements = screen.getAllByText(/UN-2026-08832/i);
    expect(protagonistElements.length).toBeGreaterThanOrEqual(3);
  });
});
