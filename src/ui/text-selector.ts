import { quadForRect, RectLike } from "../core/quads";
import type { PageViewport } from "../core/geometry";
import type { StrokeStyle, TextHighlight } from "../core/types";
import type { ScreenPoint } from "./tool-input";

export function highlightFromGesture(page: HTMLElement, canvas: HTMLCanvasElement, view: PageViewport,
  a: ScreenPoint, b: ScreenPoint, style: StrokeStyle): TextHighlight | null {
  const canvasRect = canvas.getBoundingClientRect();
  const gesture = gestureBounds(a, b);
  const document = page.ownerDocument;
  const quads: number[] = [];
  const seen = new Set<string>();
  for (const span of Array.from(page.querySelectorAll<HTMLElement>(".textLayer span"))) {
    if (!span.textContent?.trim() || !intersects(span.getBoundingClientRect(), gesture)) continue;
    const range = document.createRange();
    range.selectNodeContents(span);
    for (const rect of Array.from(range.getClientRects())) {
      const clipped = clipRect(rect, canvasRect);
      if (!clipped || !intersects(clipped, gesture)) continue;
      const quad = quadForRect(clipped, canvasRect, view);
      const key = quad.map((value) => value.toFixed(3)).join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      quads.push(...quad);
    }
    range.detach();
  }
  return quads.length ? { color: style.color, opacity: style.opacity, quads } : null;
}

function gestureBounds(a: ScreenPoint, b: ScreenPoint): RectLike {
  return {
    left: Math.min(a.x, b.x) - 2,
    right: Math.max(a.x, b.x) + 2,
    top: Math.min(a.y, b.y) - 2,
    bottom: Math.max(a.y, b.y) + 2
  };
}

function intersects(a: RectLike, b: RectLike): boolean {
  return a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
}

function clipRect(rect: RectLike, canvas: RectLike): RectLike | null {
  const clipped = {
    left: Math.max(rect.left, canvas.left),
    right: Math.min(rect.right, canvas.right),
    top: Math.max(rect.top, canvas.top),
    bottom: Math.min(rect.bottom, canvas.bottom)
  };
  return clipped.right - clipped.left >= 1 && clipped.bottom - clipped.top >= 1 ? clipped : null;
}
