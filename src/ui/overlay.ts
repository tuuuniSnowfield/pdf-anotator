import { PageViewport, viewportForRect } from "../core/geometry";
import type { InkPoint, InkStroke, OverlayContext, PageMetrics } from "../core/types";
import { drawInkStroke } from "./render";

export class InkOverlay {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private resize: ResizeObserver;
  private viewport: PageViewport | null = null;
  private activeId: number | null = null;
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
    host.classList.add("ink-on-pdf-host");
    host.appendChild(this.canvas);
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    this.ctx = ctx;
    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("pointermove", this.onMove);
    this.canvas.addEventListener("pointerup", this.onUp);
    this.canvas.addEventListener("pointercancel", this.onCancel);
    this.canvas.addEventListener("lostpointercapture", this.onLostCapture);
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
    for (const stroke of this.context.getStrokes(this.pageNumber)) {
      drawInkStroke(this.ctx, this.viewport, stroke);
    }
    if (this.activeStroke) drawInkStroke(this.ctx, this.viewport, this.activeStroke);
    this.ctx.globalAlpha = 1;
  }

  private toPoint(event: PointerEvent): InkPoint | null {
    if (!this.viewport) return null;
    const rect = this.canvas.getBoundingClientRect();
    const [x, y] = this.viewport.convertToPdfPoint(event.clientX - rect.left, event.clientY - rect.top);
    return [x, y, Math.min(1, Math.max(0, event.pressure || 0.5))];
  }

  private onDown = (event: PointerEvent) => {
    if (event.pointerType !== "pen") return;
    if (this.activeId !== null) {
      this.finish(true);
      return;
    }
    const point = this.toPoint(event);
    if (!point) return;
    event.preventDefault();
    this.activeId = event.pointerId;
    this.canvas.setPointerCapture(event.pointerId);
    this.activeStroke = { ...this.context.currentStyle(), tool: "pen", points: [point] };
    this.repaint();
  };

  private onMove = (event: PointerEvent) => {
    if (event.pointerId !== this.activeId) return;
    event.preventDefault();
    const point = this.toPoint(event);
    if (point) this.activeStroke?.points.push(point);
    this.repaint();
  };

  private onUp = (event: PointerEvent) => {
    if (event.pointerId !== this.activeId) return;
    const point = this.toPoint(event);
    if (point) this.activeStroke?.points.push(point);
    this.finish(false);
  };

  private onCancel = (event: PointerEvent) => {
    if (event.pointerId === this.activeId) this.finish(true);
  };

  private onLostCapture = (event: PointerEvent) => {
    if (event.pointerId === this.activeId) this.finish(true);
  };

  private finish(cancelled: boolean) {
    const id = this.activeId;
    const stroke = this.activeStroke;
    this.activeId = null;
    this.activeStroke = null;
    if (id !== null && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    if (!cancelled && stroke && stroke.points.length > 0) this.context.addStroke(this.pageNumber, stroke);
    this.repaint();
  }

  destroy() {
    this.resize.disconnect();
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onCancel);
    this.canvas.removeEventListener("lostpointercapture", this.onLostCapture);
    this.canvas.remove();
  }
}
