import { describe, expect, it, vi } from "vitest";
import { PageViewport } from "../src/core/geometry";
import type { StrokeStyle } from "../src/core/types";
import { highlightFromGesture } from "../src/ui/text-selector";

function fixture(top = 100) {
  const rect = { left: 100, top, right: 200, bottom: top + 20 };
  const range = { selectNodeContents: vi.fn(), getClientRects: () => [rect], detach: vi.fn() };
  const span = { textContent: "Hello", getBoundingClientRect: () => rect };
  const page = {
    ownerDocument: { createRange: () => range },
    querySelectorAll: () => [span]
  } as unknown as HTMLElement;
  const canvas = { getBoundingClientRect: () => ({ left: 50, top: 50, right: 450, bottom: 650 }) } as HTMLCanvasElement;
  const view = new PageViewport([0, 0, 400, 600], 1);
  const style: StrokeStyle = { tool: "text-highlighter", color: "#f2b600", width: 12, opacity: 0.35 };
  return { page, canvas, view, style, range };
}

describe("PDF text selector", () => {
  it("converts intersected text-layer rectangles into highlight quads", () => {
    const { page, canvas, view, style, range } = fixture();
    const result = highlightFromGesture(page, canvas, view, { x: 90, y: 105 }, { x: 210, y: 115 }, style);
    expect(result).toMatchObject({ color: style.color, opacity: style.opacity });
    expect(result?.quads).toHaveLength(8);
    expect(range.selectNodeContents).toHaveBeenCalledOnce();
    expect(range.detach).toHaveBeenCalledOnce();
  });

  it("returns null when the gesture misses all text", () => {
    const { page, canvas, view, style } = fixture(300);
    expect(highlightFromGesture(page, canvas, view, { x: 90, y: 105 }, { x: 210, y: 115 }, style)).toBeNull();
  });

  it("clips text rectangles to the PDF canvas", () => {
    const { page, canvas, view, style } = fixture();
    const result = highlightFromGesture(page, canvas, view, { x: 0, y: 105 }, { x: 500, y: 115 }, style);
    expect(result?.quads).toHaveLength(8);
    expect(Math.min(...result!.quads.filter((_, index) => index % 2 === 0))).toBeGreaterThanOrEqual(0);
  });
});
