import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Dialog } from "./Dialog";

describe("Dialog Primitive", () => {
  it("does not render when isOpen is false", () => {
    render(
      <Dialog isOpen={false} onClose={vi.fn()} title="Test Dialog">
        <div>Modal Content</div>
      </Dialog>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders when isOpen is true with title and children", () => {
    render(
      <Dialog isOpen={true} onClose={vi.fn()} title="Clinical Inspection">
        <div>Inspection Content</div>
      </Dialog>
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Clinical Inspection")).toBeInTheDocument();
    expect(screen.getByText("Inspection Content")).toBeInTheDocument();
  });

  it("calls onClose when Escape key is pressed", () => {
    const handleClose = vi.fn();
    render(
      <Dialog isOpen={true} onClose={handleClose} title="Inspection Modal">
        <div>Content</div>
      </Dialog>
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when close button is clicked", () => {
    const handleClose = vi.fn();
    render(
      <Dialog isOpen={true} onClose={handleClose} title="Inspection Modal">
        <div>Content</div>
      </Dialog>
    );
    const closeBtn = screen.getByRole("button", { name: /Close dialog/i });
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
