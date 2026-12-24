import type { Bounds, InkPoint, InkShape, StrokeStyle } from "./types";

export function normalizeBounds(a: InkPoint, b: InkPoint): Bounds {
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
}

export function shapeFromDrag(tool: StrokeStyle["tool"], a: InkPoint, b: InkPoint,
  style: StrokeStyle): InkShape | null {
  if (tool !== "rectangle" && tool !== "ellipse") return null;
  const bounds = normalizeBounds(a, b);
  if (bounds[2] - bounds[0] < 1 || bounds[3] - bounds[1] < 1) return null;
  return { shape: tool, color: style.color, width: style.width, opacity: style.opacity, bounds };
}

export function textBounds(a: InkPoint, b: InkPoint, fontSize: number,
  viewBox: [number, number, number, number]): Bounds {
  const dragged = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 2;
  const raw = dragged ? normalizeBounds(a, b) : [a[0], a[1] - fontSize * 2, a[0] + 200, a[1] + fontSize] as Bounds;
  return clipBounds(raw, viewBox, Math.max(20, fontSize * 2), fontSize * 3);
}

export function clipBounds(bounds: Bounds, viewBox: [number, number, number, number],
  minWidth = 1, minHeight = 1): Bounds {
  const [vx0, vy0, vx1, vy1] = viewBox;
  const width = Math.min(minWidth, vx1 - vx0);
  const height = Math.min(minHeight, vy1 - vy0);
  const x0 = clamp(bounds[0], vx0, vx1 - width);
  const y0 = clamp(bounds[1], vy0, vy1 - height);
  const x1 = clamp(bounds[2], x0 + width, vx1);
  const y1 = clamp(bounds[3], y0 + height, vy1);
  return [x0, y0, x1, y1];
}

export function quadBounds(quads: number[]): Bounds {
  const xs = quads.filter((_, index) => index % 2 === 0);
  const ys = quads.filter((_, index) => index % 2 === 1);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export function padBounds(bounds: Bounds, padding: number): Bounds {
  return [bounds[0] - padding, bounds[1] - padding, bounds[2] + padding, bounds[3] + padding];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
