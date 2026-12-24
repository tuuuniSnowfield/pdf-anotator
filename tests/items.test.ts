import { describe, expect, it } from "vitest";
import { clipBounds, padBounds, quadBounds, shapeFromDrag, textBounds } from "../src/core/items";
import { styleForTool } from "../src/core/style";
import type { InkPoint, StrokeStyle } from "../src/core/types";

const a: InkPoint = [80, 90, 0.5];
const b: InkPoint = [20, 30, 0.5];
const style: StrokeStyle = { tool: "pen", color: "#d20f39", width: 2.5, opacity: 1 };

describe("annotation item geometry", () => {
  it("creates normalized rectangle and ellipse shapes from a drag", () => {
    expect(shapeFromDrag("rectangle", a, b, style)).toEqual({
      shape: "rectangle", color: style.color, width: style.width, opacity: 1,
      bounds: [20, 30, 80, 90]
    });
    expect(shapeFromDrag("ellipse", a, b, style)?.shape).toBe("ellipse");
    expect(shapeFromDrag("rectangle", a, a, style)).toBeNull();
    expect(shapeFromDrag("pen", a, b, style)).toBeNull();
  });

  it("creates and clips text bounds", () => {
    expect(textBounds(a, a, 14, [0, 0, 300, 500])).toEqual([80, 62, 280, 104]);
    expect(clipBounds([-20, -20, 500, 600], [0, 0, 300, 500], 20, 30)).toEqual([0, 0, 300, 500]);
    expect(clipBounds([0, 0, 10, 10], [0, 0, 5, 5], 20, 30)).toEqual([0, 0, 5, 5]);
  });

  it("computes quad and padded bounds", () => {
    expect(quadBounds([10, 20, 30, 20, 10, 40, 30, 40])).toEqual([10, 20, 30, 40]);
    expect(padBounds([10, 20, 30, 40], 2)).toEqual([8, 18, 32, 42]);
  });

  it("styles markers and preserves a text font size", () => {
    expect(styleForTool(style, "highlighter")).toMatchObject({ opacity: 0.35, width: 12 });
    expect(styleForTool(style, "text")).toMatchObject({ opacity: 1, fontSize: 14 });
    expect(styleForTool(style, "text-highlighter")).toMatchObject({ opacity: 0.35 });
  });
});
