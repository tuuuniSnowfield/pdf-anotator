import { describe, expect, it } from "vitest";
import { PageViewport } from "../src/core/geometry";
import { quadForRect } from "../src/core/quads";

describe("text highlight quads", () => {
  it("converts screen rectangles to ordered PDF quad points", () => {
    const view = new PageViewport([0, 0, 200, 400], 2);
    const quad = quadForRect({ left: 110, top: 220, right: 150, bottom: 240 },
      { left: 100, top: 200, right: 500, bottom: 1000 }, view);
    expect(quad).toEqual([5, 390, 25, 390, 5, 380, 25, 380]);
  });

  it("round-trips every corner through the page viewport", () => {
    const view = new PageViewport([20, 30, 320, 430], 1.5, 90);
    const canvas = { left: 50, top: 60, right: 500, bottom: 800 };
    const quad = quadForRect({ left: 90, top: 100, right: 160, bottom: 130 }, canvas, view);
    for (let index = 0; index < quad.length; index += 2) {
      const screen = view.convertToViewportPoint(quad[index], quad[index + 1]);
      expect(screen[0]).toBeCloseTo([40, 110, 40, 110][index / 2]);
      expect(screen[1]).toBeCloseTo([40, 40, 70, 70][index / 2]);
    }
  });
});
