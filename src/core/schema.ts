import { strokeHitTest } from "./geometry";
import type { InkPage, InkPoint, InkSidecar, InkStroke } from "./types";

export function sidecarPath(pdfPath: string): string {
  return `${pdfPath}.ink.json`;
}

export function emptySidecar(pdfPath: string): InkSidecar {
  return { version: 1, pdf: pdfPath.split("/").pop() ?? pdfPath, pages: [] };
}

export function addStroke(data: InkSidecar, pageNumber: number, stroke: InkStroke): InkSidecar {
  const copy = { ...stroke, points: stroke.points.map((p) => [...p] as InkPoint) };
  const existing = data.pages.find((page) => page.page === pageNumber);
  const page = { page: pageNumber, strokes: [...(existing?.strokes ?? []), copy] };
  const pages = existing
    ? data.pages.map((item) => item.page === pageNumber ? page : item)
    : [...data.pages, page].sort((a, b) => a.page - b.page);
  return { ...data, pages };
}

export function eraseStrokeAt(data: InkSidecar, pageNumber: number, point: InkPoint, radius: number): InkSidecar {
  const page = data.pages.find((item) => item.page === pageNumber);
  if (!page) return data;
  for (let index = page.strokes.length - 1; index >= 0; index--) {
    if (!strokeHitTest(page.strokes[index], point, radius)) continue;
    const strokes = page.strokes.filter((_, itemIndex) => itemIndex !== index);
    const pages = data.pages.map((item) => item.page === pageNumber ? { ...item, strokes } : item)
      .filter((item) => item.strokes.length > 0);
    return { ...data, pages };
  }
  return data;
}

export function serializeSidecar(data: InkSidecar): string {
  const normalized: InkSidecar = {
    version: 1,
    pdf: data.pdf,
    pages: data.pages.map((page) => ({
      page: page.page,
      strokes: page.strokes.map((stroke) => ({
        tool: stroke.tool, color: stroke.color, width: stroke.width,
        opacity: stroke.opacity,
        points: stroke.points.map((p) => [p[0], p[1], p[2]] as InkPoint)
      }))
    }))
  };
  return `${JSON.stringify(normalized, null, 2)}\n`;
}

export function parseSidecar(raw: string): InkSidecar {
  const value = record(JSON.parse(raw));
  if (value.version !== 1 || typeof value.pdf !== "string" || !Array.isArray(value.pages)) invalid();
  return { version: 1, pdf: value.pdf, pages: value.pages.map(parsePage) };
}

function parsePage(value: unknown): InkPage {
  const page = record(value);
  if (typeof page.page !== "number" || !Number.isInteger(page.page) || page.page < 1 ||
    !Array.isArray(page.strokes)) invalid();
  return { page: page.page, strokes: page.strokes.map(parseStroke) };
}

function parseStroke(value: unknown): InkStroke {
  const stroke = record(value);
  if ((stroke.tool !== "pen" && stroke.tool !== "highlighter") ||
    typeof stroke.color !== "string" || typeof stroke.width !== "number" ||
    !Number.isFinite(stroke.width) || stroke.width <= 0 ||
    typeof stroke.opacity !== "number" || !Number.isFinite(stroke.opacity) ||
    stroke.opacity < 0 || stroke.opacity > 1 || !Array.isArray(stroke.points) ||
    stroke.points.length === 0) invalid();
  return {
    tool: stroke.tool, color: stroke.color, width: stroke.width,
    opacity: stroke.opacity, points: stroke.points.map(parsePoint)
  };
}

function parsePoint(value: unknown): InkPoint {
  if (!Array.isArray(value) || value.length !== 3 ||
    !value.every((part) => typeof part === "number" && Number.isFinite(part)) ||
    value[2] < 0 || value[2] > 1) invalid();
  return [value[0], value[1], value[2]];
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}

function invalid(): never {
  throw new Error("Invalid ink sidecar schema");
}
