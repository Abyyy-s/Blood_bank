import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "./Button";

describe("Button Primitive", () => {
  it("renders with children text", () => {
    render(<Button>Authorize Donation</Button>);
    expect(screen.getByRole("button", { name: /Authorize Donation/i })).toBeInTheDocument();
  });

  it("handles click events", () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);
    fireEvent.click(screen.getByRole("button", { name: /Click Me/i }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("renders loading state and disables interaction", () => {
    const handleClick = vi.fn();
    render(<Button isLoading onClick={handleClick}>Processing</Button>);
    const button = screen.getByRole("button", { name: /Processing/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it("supports laser emerald variant", () => {
    render(<Button variant="laser">Laser Pass</Button>);
    const button = screen.getByRole("button", { name: /Laser Pass/i });
    expect(button).toHaveClass("bg-laser-emerald");
  });
});
