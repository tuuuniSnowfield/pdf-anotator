import { PageViewport, viewportForRect } from "../core/geometry";
import { wrapText } from "../core/text";
import type { Bounds, InkPoint, InkStroke, OverlayContext, PageMetrics, StrokeStyle } from "../core/types";
import { notifyError } from "./errors";
import { InkInput } from "./input";
import { createOverlayTools } from "./overlay-tools";
import { drawHighlights } from "./render-highlights";
import { drawStrokes } from "./render";
import { drawShapes } from "./render-shapes";
import { drawTexts } from "./render-text";
import type { ToolInput } from "./tool-input";
import type { ToolPreview } from "./tool-input";

export class InkOverlay {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private resize: ResizeObserver;
  private input: InkInput;
  private toolInput: ToolInput;
  private viewport: PageViewport | null = null;
  private activeStroke: InkStroke | null = null;
  private preview: ToolPreview | null = null;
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
      toPoint: (event) => this.toPoint(event), currentStyle: () => this.context.currentStyle(),
      addStroke: (stroke) => this.context.addStroke(this.pageNumber, stroke),
      eraseAt: (point, radius) => this.context.eraseAt(this.pageNumber, point, radius),
      setActiveStroke: (stroke) => { this.activeStroke = stroke; }, repaint: () => this.repaint(),
      inputMode: () => this.context.inputMode(), penSeen: () => this.context.penSeen(),
      markPenSeen: () => this.context.markPenSeen()
    });
    this.toolInput = createOverlayTools(this.canvas, page, metrics, pageNumber, context, {
      toPoint: (event) => this.toPoint(event), viewport: () => this.viewport,
      repaint: () => this.repaint(), setPreview: (preview) => { this.preview = preview; },
      requestText: (bounds, style) => {
        void this.requestText(bounds, style).catch((error) => notifyError("Ink on PDF could not add text", error));
      }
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
    const view = this.viewport;
    const highlights = [...this.context.getHighlights(this.pageNumber)];
    if (this.preview?.highlight) highlights.push(this.preview.highlight);
    drawHighlights(this.ctx, view, highlights, this.width, this.height);
    const strokes = [...this.context.getStrokes(this.pageNumber)];
    if (this.activeStroke) strokes.push(this.activeStroke);
    drawStrokes(this.ctx, view, strokes, this.width, this.height);
    const shapes = [...this.context.getShapes(this.pageNumber)];
    if (this.preview?.shape) shapes.push(this.preview.shape);
    drawShapes(this.ctx, view, shapes);
    const texts = [...this.context.getTexts(this.pageNumber)];
    if (this.preview?.text) texts.push(this.preview.text);
    drawTexts(this.ctx, view, texts);
  }

  private toPoint(event: PointerEvent): InkPoint | null {
    if (!this.viewport) return null;
    const rect = this.canvas.getBoundingClientRect();
    const [x, y] = this.viewport.convertToPdfPoint(event.clientX - rect.left, event.clientY - rect.top);
    return [x, y, Math.min(1, Math.max(0, event.pressure || 0.5))];
  }

  private async requestText(bounds: Bounds, style: StrokeStyle) {
    const value = await this.context.promptText();
    if (!value || !this.viewport) return;
    const size = style.fontSize ?? 14;
    const maxWidth = Math.max(1, (bounds[2] - bounds[0]) * this.viewport.scale - 4);
    const lines = wrapText(value, maxWidth, (line) => this.measure(line, size * this.viewport!.scale));
    this.context.addText(this.pageNumber, { lines, color: style.color, opacity: style.opacity,
      fontSize: size, bounds });
    this.repaint();
  }

  private measure(line: string, size: number): number {
    this.ctx.font = `${size}px sans-serif`;
    return this.ctx.measureText(line).width;
  }

  syncTouchAction() { this.input.syncTouchAction(); this.toolInput.syncTouchAction(); }
  setHidden(hidden: boolean) { this.canvas.hidden = hidden; if (!hidden) this.sync(); }
  destroy() { this.input.destroy(); this.toolInput.destroy(); this.resize.disconnect(); this.canvas.remove(); }
}
