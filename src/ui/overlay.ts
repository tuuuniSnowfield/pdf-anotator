import { PageViewport, viewportForRect } from "../core/geometry";
import type { InkPoint, InkStroke, OverlayContext, PageMetrics } from "../core/types";
import { InkInput } from "./input";
import { drawStrokes } from "./render";

export class InkOverlay {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private resize: ResizeObserver;
  private input: InkInput;
  private viewport: PageViewport | null = null;
  private activeStroke: InkStroke | null = null;
  private width = 0;
  private height = 0;

  constructor(readonly source: HTMLCanvasElement, page: HTMLElement,
    readonly pageNumber: number, private metrics: PageMetrics,
    private context: OverlayContext) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "ink-on-pdf-overlay";
    this.canvas.setAttribute("aria-hidden", "true");
    const host = source.parentElement ?? page;
    if (window.getComputedStyle(host).position === "static") host.classList.add("ink-on-pdf-host");
    host.appendChild(this.canvas);
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    this.ctx = ctx;
    this.input = new InkInput(this.canvas, {
      toPoint: (event) => this.toPoint(event),
      currentStyle: () => this.context.currentStyle(),
      addStroke: (stroke) => this.context.addStroke(this.pageNumber, stroke),
      eraseAt: (point, radius) => this.context.eraseAt(this.pageNumber, point, radius),
      setActiveStroke: (stroke) => { this.activeStroke = stroke; },
      repaint: () => this.repaint(),
      inputMode: () => this.context.inputMode(),
      penSeen: () => this.context.penSeen(),
      markPenSeen: () => this.context.markPenSeen()
    });
    this.resize = new ResizeObserver(() => this.sync());
    this.resize.observe(source);
    this.sync();
  }

  sync() {
    const rect = this.source.getBoundingClientRect();
    const hostRect = this.canvas.parentElement?.getBoundingClientRect();
    if (!hostRect || rect.width < 1 || rect.height < 1) return;
    const ratio = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;
    Object.assign(this.canvas.style, {
      left: `${rect.left - hostRect.left}px`, top: `${rect.top - hostRect.top}px`,
      width: `${rect.width}px`, height: `${rect.height}px`
    });
    this.canvas.width = Math.round(rect.width * ratio);
    this.canvas.height = Math.round(rect.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.viewport = viewportForRect(this.metrics, rect.width);
    this.repaint();
  }

  repaint() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    if (!this.viewport) return;
    const strokes = [...this.context.getStrokes(this.pageNumber)];
    if (this.activeStroke) strokes.push(this.activeStroke);
    drawStrokes(this.ctx, this.viewport, strokes, this.width, this.height);
  }

  private toPoint(event: PointerEvent): InkPoint | null {
    if (!this.viewport) return null;
    const rect = this.canvas.getBoundingClientRect();
    const [x, y] = this.viewport.convertToPdfPoint(event.clientX - rect.left, event.clientY - rect.top);
    return [x, y, Math.min(1, Math.max(0, event.pressure || 0.5))];
  }

  syncTouchAction() { this.input.syncTouchAction(); }

  setHidden(hidden: boolean) {
    this.canvas.hidden = hidden;
    if (!hidden) this.sync();
  }

  destroy() {
    this.input.destroy();
    this.resize.disconnect();
    this.canvas.remove();
  }
}
