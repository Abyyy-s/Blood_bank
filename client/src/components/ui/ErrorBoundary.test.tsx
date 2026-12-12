import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ErrorBoundary } from "./ErrorBoundary";

function Bomb({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error("Simulated Workstation Crash");
  }
  return <div>Operational Workstation Active</div>;
}

describe("ErrorBoundary Clinical Resilience Suite", () => {
  it("renders children when no errors occur", () => {
    render(
      <ErrorBoundary>
        <Bomb shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText("Operational Workstation Active")).toBeInTheDocument();
  });

  it("catches errors and renders sanitized clinical recovery UI", () => {
    // Suppress console.error in tests
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ErrorBoundary fallbackTitle="DONOR WORKSTATION ANOMALY">
        <Bomb shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("DONOR WORKSTATION ANOMALY")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reset Workstation View/i })).toBeInTheDocument();

    spy.mockRestore();
  });
});
