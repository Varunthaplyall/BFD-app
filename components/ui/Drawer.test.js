import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import Drawer from "./Drawer.js";

function Harness({ side = "right" }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <Drawer open={open} onClose={() => setOpen(false)} side={side} title="Filters">
        <p>Drawer body</p>
      </Drawer>
    </>
  );
}

describe("Drawer", () => {
  it("renders title and body when open", () => {
    render(<Harness />);
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("Filters")).toBeTruthy();
    expect(screen.getByText("Drawer body")).toBeTruthy();
  });

  it("calls onClose on backdrop / close button click", () => {
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title="X">
        <p>body</p>
      </Drawer>
    );
    fireEvent.click(screen.getByLabelText("Close panel"));
    expect(onClose).toHaveBeenCalled();
  });

  it("renders nothing when closed", () => {
    render(<HarnessClosed />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

function HarnessClosed() {
  return (
    <Drawer open={false} onClose={() => {}} title="X">
      <p>body</p>
    </Drawer>
  );
}
