import { strokeHitTest } from "./geometry";
import { quadBounds } from "./items";
import type { Bounds, InkPage, InkPoint, InkShape, InkSidecar, InkStroke, InkText, TextHighlight } from "./types";

export { parseSidecar, serializeSidecar } from "./schema-codec";

export function sidecarPath(pdfPath: string): string {
  return `${pdfPath}.ink.json`;
}

export function emptySidecar(pdfPath: string): InkSidecar {
  return { version: 2, pdf: pdfPath.split("/").pop() ?? pdfPath, pages: [] };
}

export function emptyPage(page: number): InkPage {
  return { page, strokes: [], shapes: [], texts: [], highlights: [] };
}

export function addStroke(data: InkSidecar, pageNumber: number, stroke: InkStroke): InkSidecar {
  const copy = { ...stroke, points: stroke.points.map((p) => [...p] as InkPoint) };
  return updatePage(data, pageNumber, (page) => ({ ...page, strokes: [...page.strokes, copy] }));
}

export function addShape(data: InkSidecar, pageNumber: number, shape: InkShape): InkSidecar {
  const copy = { ...shape, bounds: [...shape.bounds] as Bounds };
  return updatePage(data, pageNumber, (page) => ({ ...page, shapes: [...page.shapes, copy] }));
}

export function addText(data: InkSidecar, pageNumber: number, text: InkText): InkSidecar {
  const copy = { ...text, lines: [...text.lines], bounds: [...text.bounds] as Bounds };
  return updatePage(data, pageNumber, (page) => ({ ...page, texts: [...page.texts, copy] }));
}

export function addTextHighlight(data: InkSidecar, pageNumber: number, highlight: TextHighlight): InkSidecar {
  const copy = { ...highlight, quads: [...highlight.quads] };
  return updatePage(data, pageNumber, (page) => ({ ...page, highlights: [...page.highlights, copy] }));
}

function updatePage(data: InkSidecar, pageNumber: number, update: (page: InkPage) => InkPage): InkSidecar {
  const existing = data.pages.find((page) => page.page === pageNumber);
  const updated = update(existing ?? emptyPage(pageNumber));
  const pages = existing
    ? data.pages.map((page) => page.page === pageNumber ? updated : page)
    : [...data.pages, updated].sort((a, b) => a.page - b.page);
  return { ...data, pages };
}

export function eraseStrokeAt(data: InkSidecar, pageNumber: number, point: InkPoint, radius: number): InkSidecar {
  const page = data.pages.find((item) => item.page === pageNumber);
  if (!page) return data;
  const strokes = eraseLast(page.strokes, (stroke) => strokeHitTest(stroke, point, radius));
  if (strokes) return replacePage(data, page, { ...page, strokes });
  const shapes = eraseLast(page.shapes, (shape) => inside(point, shape.bounds, radius));
  if (shapes) return replacePage(data, page, { ...page, shapes });
  const texts = eraseLast(page.texts, (text) => inside(point, text.bounds, radius));
  if (texts) return replacePage(data, page, { ...page, texts });
  const highlights = eraseLast(page.highlights, (highlight) => inside(point, quadBounds(highlight.quads), radius));
  if (highlights) return replacePage(data, page, { ...page, highlights });
  return data;
}

function eraseLast<T>(items: T[], hit: (item: T) => boolean): T[] | null {
  for (let index = items.length - 1; index >= 0; index--) {
    if (hit(items[index])) return items.filter((_, itemIndex) => itemIndex !== index);
  }
  return null;
}

function replacePage(data: InkSidecar, previous: InkPage, page: InkPage): InkSidecar {
  const pages = data.pages.map((item) => item.page === previous.page ? page : item)
    .filter((item) => item.strokes.length + item.shapes.length + item.texts.length + item.highlights.length > 0);
  return { ...data, pages };
}

function inside(point: InkPoint, bounds: Bounds, radius: number): boolean {
  return point[0] >= bounds[0] - radius && point[0] <= bounds[2] + radius &&
    point[1] >= bounds[1] - radius && point[1] <= bounds[3] + radius;
}
