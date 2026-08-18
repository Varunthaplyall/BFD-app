import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ProductGallery from "./ProductGallery.js";

describe("ProductGallery", () => {
  it("renders the first image as the main view", () => {
    render(<ProductGallery images={["/a.jpg", "/b.jpg"]} name="Fox" />);
    const imgs = screen.getAllByRole("img");
    expect(imgs[0].getAttribute("alt")).toBe("Fox");
  });

  it("hides the thumbnail rail for a single image", () => {
    render(<ProductGallery images={["/a.jpg"]} name="Fox" />);
    expect(screen.queryByLabelText(/View image/i)).not.toBeInTheDocument();
  });

  it("marks the clicked thumbnail as active", () => {
    render(<ProductGallery images={["/a.jpg", "/b.jpg"]} name="Fox" />);
    const second = screen.getByLabelText("View image 2");
    fireEvent.click(second);
    expect(second.getAttribute("aria-current")).toBe("true");
  });
});
