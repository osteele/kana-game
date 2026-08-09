import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { HelpModal } from "./HelpModal";

afterEach(cleanup);

describe("HelpModal", () => {
  test("opens as a modal, labels itself, and moves focus inside", () => {
    render(<HelpModal onClose={() => undefined} />);

    const dialog = screen.getByRole("dialog", { name: "How to Play" });
    const closeButton = screen.getByRole("button", { name: "Got it!" });

    expect(dialog).toHaveProperty("open", true);
    expect(document.activeElement).toBe(closeButton);
  });

  test("requests close for Escape and backdrop interactions", () => {
    const onClose = mock(() => undefined);
    render(<HelpModal onClose={onClose} />);

    const dialog = screen.getByRole("dialog", { name: "How to Play" });
    const cancelEvent = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancelEvent);
    fireEvent.click(dialog);

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
