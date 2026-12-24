import type { InkPage, InkSidecar, InkShape, InkStroke, InkText, TextHighlight } from "./types";
import { bounds, color, fontSize, invalid, numbers, opacity, point, record, width } from "./schema-valid";

export function serializeSidecar(data: InkSidecar): string {
  const normalized: InkSidecar = {
    version: 2,
    pdf: data.pdf,
    pages: data.pages.map((page) => ({
      page: page.page,
      strokes: page.strokes.map((stroke) => ({
        tool: stroke.tool, color: stroke.color, width: stroke.width, opacity: stroke.opacity,
        points: stroke.points.map((p) => [p[0], p[1], p[2]])
      })),
      shapes: page.shapes.map((shape) => ({ ...shape, bounds: [...shape.bounds] })),
      texts: page.texts.map((text) => ({ ...text, lines: [...text.lines], bounds: [...text.bounds] })),
      highlights: page.highlights.map((highlight) => ({ ...highlight, quads: [...highlight.quads] }))
    }))
  };
  return `${JSON.stringify(normalized, null, 2)}\n`;
}

export function parseSidecar(raw: string): InkSidecar {
  const value = record(JSON.parse(raw));
  if ((value.version !== 1 && value.version !== 2) || typeof value.pdf !== "string" || !Array.isArray(value.pages)) invalid();
  return { version: 2, pdf: value.pdf, pages: value.pages.map(parsePage) };
}

function parsePage(value: unknown): InkPage {
  const page = record(value);
  if (typeof page.page !== "number" || !Number.isInteger(page.page) || page.page < 1 || !Array.isArray(page.strokes)) invalid();
  return {
    page: page.page,
    strokes: page.strokes.map(parseStroke),
    shapes: array(page.shapes).map(parseShape),
    texts: array(page.texts).map(parseText),
    highlights: array(page.highlights).map(parseHighlight)
  };
}

function parseStroke(value: unknown): InkStroke {
  const stroke = record(value);
  if (stroke.tool !== "pen" && stroke.tool !== "highlighter") invalid();
  const points = array(stroke.points).map(point);
  if (points.length === 0) invalid();
  return { tool: stroke.tool, color: color(stroke.color), width: width(stroke.width),
    opacity: opacity(stroke.opacity), points };
}

function parseShape(value: unknown): InkShape {
  const shape = record(value);
  if (shape.shape !== "rectangle" && shape.shape !== "ellipse") invalid();
  return { shape: shape.shape, color: color(shape.color), width: width(shape.width),
    opacity: opacity(shape.opacity), bounds: bounds(shape.bounds) };
}

function parseText(value: unknown): InkText {
  const text = record(value);
  if (!Array.isArray(text.lines) || text.lines.length === 0 ||
    !text.lines.every((line) => typeof line === "string") || !text.lines.some((line) => line.length > 0)) invalid();
  return { lines: [...text.lines] as string[], color: color(text.color), opacity: opacity(text.opacity),
    fontSize: fontSize(text.fontSize), bounds: bounds(text.bounds) };
}

function parseHighlight(value: unknown): TextHighlight {
  const highlight = record(value);
  const quads = numbers(highlight.quads);
  if (quads.length === 0 || quads.length % 8 !== 0) invalid();
  return { color: color(highlight.color), opacity: opacity(highlight.opacity), quads };
}

function array(value: unknown): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) invalid();
  return value;
}
