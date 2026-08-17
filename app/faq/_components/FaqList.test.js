import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FaqList from "./FaqList.js";

const FAQS = [
  { q: "Do you rent costumes?", a: "Yes, many costumes are available to rent." },
  { q: "Can you make a custom costume?", a: "Yes, submit a custom request." },
];

describe("FaqList", () => {
  it("renders questions and toggles answers", () => {
    render(<FaqList items={FAQS} />);
    expect(screen.getByText("Do you rent costumes?")).toBeTruthy();
    // answer hidden initially
    expect(screen.queryByText(/many costumes are available/i)).toBeNull();
    fireEvent.click(screen.getByText("Do you rent costumes?"));
    expect(screen.getByText(/many costumes are available/i)).toBeTruthy();
  });
});
