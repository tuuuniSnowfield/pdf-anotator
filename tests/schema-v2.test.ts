import { describe, expect, it } from "vitest";
import { addShape, addStroke, addText, addTextHighlight, emptySidecar, eraseStrokeAt,
  parseSidecar, serializeSidecar } from "../src/core/schema";
import type { InkShape, InkStroke, InkText, TextHighlight } from "../src/core/types";

const stroke: InkStroke = { tool: "pen", color: "#d20f39", width: 2, opacity: 1, points: [[5, 5, 0.5], [15, 15, 0.5]] };
const shape: InkShape = { shape: "rectangle", color: "#1769aa", width: 2, opacity: 1, bounds: [30, 30, 60, 60] };
const text: InkText = { lines: ["Hello", "world"], color: "#202124", opacity: 1, fontSize: 14, bounds: [70, 70, 150, 120] };
const highlight: TextHighlight = { color: "#f2b600", opacity: 0.35,
  quads: [160, 100, 200, 100, 160, 80, 200, 80] };

describe("schema version 2", () => {
  it("round-trips every annotation item type", () => {
    let data = emptySidecar("notes.pdf");
    data = addStroke(data, 1, stroke);
    data = addShape(data, 1, shape);
    data = addText(data, 1, text);
    data = addTextHighlight(data, 1, highlight);
    expect(parseSidecar(serializeSidecar(data))).toEqual(data);
    expect(JSON.parse(serializeSidecar(data)).version).toBe(2);
  });

  it("erases shapes, text boxes, and text highlights as whole items", () => {
    let data = addShape(emptySidecar("notes.pdf"), 1, shape);
    data = eraseStrokeAt(data, 1, [40, 40, 0.5], 1);
    expect(data.pages).toEqual([]);
    data = addText(emptySidecar("notes.pdf"), 1, text);
    data = eraseStrokeAt(data, 1, [80, 80, 0.5], 1);
    expect(data.pages).toEqual([]);
    data = addTextHighlight(emptySidecar("notes.pdf"), 1, highlight);
    data = eraseStrokeAt(data, 1, [180, 90, 0.5], 1);
    expect(data.pages).toEqual([]);
  });

  it("rejects malformed new items and unknown versions", () => {
    expect(() => parseSidecar(JSON.stringify({ version: 3, pdf: "x.pdf", pages: [] }))).toThrow();
    expect(() => parseSidecar(JSON.stringify({ version: 2, pdf: "x.pdf", pages: [{
      page: 1, strokes: [], shapes: [{ ...shape, bounds: [5, 5, 1, 1] }], texts: [], highlights: []
    }] }))).toThrow();
    expect(() => parseSidecar(JSON.stringify({ version: 2, pdf: "x.pdf", pages: [{
      page: 1, strokes: [], shapes: [], texts: [], highlights: [{ ...highlight, quads: [1, 2] }]
    }] }))).toThrow();
  });
});
