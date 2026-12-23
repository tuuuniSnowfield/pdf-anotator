import { describe, expect, it } from "vitest";
import { PageViewport, viewportForRect } from "../src/core/geometry";

describe("PDF viewport coordinates", () => {
  it.each([0, 90, 180, 270])("round-trips points at rotation %i", (rotation) => {
    const view = new PageViewport([10, 20, 410, 620], 2, rotation);
    for (const point of [[10, 20], [200, 300], [410, 620]]) {
      const screen = view.convertToViewportPoint(point[0], point[1]);
      const pdf = view.convertToPdfPoint(screen[0], screen[1]);
      expect(pdf[0]).toBeCloseTo(point[0]);
      expect(pdf[1]).toBeCloseTo(point[1]);
    }
  });

  it("uses the displayed width to survive zoom changes", () => {
    const metrics = { viewBox: [0, 0, 300, 600] as [number, number, number, number], rotation: 0 };
    const small = viewportForRect(metrics, 300);
    const large = viewportForRect(metrics, 600);
    expect(small.convertToViewportPoint(30, 600)).toEqual([30, 0]);
    expect(large.convertToViewportPoint(30, 600)).toEqual([60, 0]);
    expect(large.convertToPdfPoint(60, 0)).toEqual([30, 600]);
  });
});
