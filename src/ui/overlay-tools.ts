import { textBounds } from "../core/items";
import type { PageViewport } from "../core/geometry";
import type { Bounds, InkPoint, OverlayContext, PageMetrics, StrokeStyle } from "../core/types";
import { highlightFromGesture } from "./text-selector";
import { ToolInput, ToolPreview } from "./tool-input";

export interface OverlayToolHost {
  toPoint(event: PointerEvent): InkPoint | null;
  viewport(): PageViewport | null;
  repaint(): void;
  setPreview(preview: ToolPreview | null): void;
  requestText(bounds: Bounds, style: StrokeStyle): void;
}

export function createOverlayTools(canvas: HTMLCanvasElement, page: HTMLElement, metrics: PageMetrics,
  pageNumber: number, context: OverlayContext, host: OverlayToolHost): ToolInput {
  return new ToolInput(canvas, {
    toPoint: (event) => host.toPoint(event),
    currentStyle: () => context.currentStyle(),
    inputMode: () => context.inputMode(),
    penSeen: () => context.penSeen(),
    markPenSeen: () => context.markPenSeen(),
    makeTextBounds: (a, b, style) => textBounds(a, b, style.fontSize ?? 14, metrics.viewBox),
    highlight: (a, b, style) => {
      const view = host.viewport();
      return view ? highlightFromGesture(page, canvas, view, a, b, style) : null;
    },
    addShape: (shape) => context.addShape(pageNumber, shape),
    addTextHighlight: (highlight) => context.addTextHighlight(pageNumber, highlight),
    requestText: (bounds, style) => host.requestText(bounds, style),
    setPreview: (preview) => host.setPreview(preview),
    repaint: () => host.repaint()
  });
}
