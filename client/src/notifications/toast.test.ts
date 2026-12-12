import { describe, it, expect, vi } from "vitest";
import { notify } from "./toast";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
    dismiss: vi.fn(),
  },
}));

describe("Clinical Toast Notification Suite", () => {
  it("triggers toast.success with expected clinical duration", () => {
    notify.success("Test Success", { description: "Action logged" });
    expect(toast.success).toHaveBeenCalledWith("Test Success", {
      description: "Action logged",
      duration: 4000,
    });
  });

  it("triggers toast.error with higher duration for visibility", () => {
    notify.error("Connection Failed");
    expect(toast.error).toHaveBeenCalledWith("Connection Failed", {
      description: undefined,
      duration: 5000,
    });
  });

  it("triggers toast.warning and toast.info", () => {
    notify.warning("Cold-chain near threshold");
    expect(toast.warning).toHaveBeenCalled();

    notify.info("System rehydrated");
    expect(toast.info).toHaveBeenCalled();
  });

  it("triggers toast.dismiss", () => {
    notify.dismiss("toast_123");
    expect(toast.dismiss).toHaveBeenCalledWith("toast_123");
  });
});
