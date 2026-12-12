import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { UnitIdentifier } from "./UnitIdentifier";

describe("UnitIdentifier Clinical Primitive", () => {
  it("renders serialized unit barcode text and blood group tag", () => {
    render(
      <UnitIdentifier
        unitId="UN-2026-08832"
        bloodGroup="O-Rh-"
        componentType="PRBC"
      />
    );
    expect(screen.getByText("UN-2026-08832")).toBeInTheDocument();
    expect(screen.getByText("O-Rh-")).toBeInTheDocument();
    expect(screen.getByText("PRBC")).toBeInTheDocument();
  });

  it("handles copy action to clipboard", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(<UnitIdentifier unitId="UN-2026-08832" />);
    const copyButton = screen.getByRole("button", {
      name: /Copy unit barcode UN-2026-08832/i,
    });
    await act(async () => {
      fireEvent.click(copyButton);
    });
    expect(writeTextMock).toHaveBeenCalledWith("UN-2026-08832");
  });
});
