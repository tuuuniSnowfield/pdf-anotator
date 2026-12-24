import { allowsPointer } from "../core/input";
import { shapeFromDrag } from "../core/items";
import type { Bounds, InkPoint, InkShape, InkText, InputMode, StrokeStyle, TextHighlight, Tool } from "../core/types";
import { GestureGuard } from "./gesture";

export interface ScreenPoint { x: number; y: number }
export interface ToolPreview {
  shape?: InkShape | null;
  text?: InkText | null;
  highlight?: TextHighlight | null;
}

export interface ToolInputContext {
  toPoint(event: PointerEvent): InkPoint | null;
  currentStyle(): StrokeStyle;
  inputMode(): InputMode;
  penSeen(): boolean;
  markPenSeen(): void;
  makeTextBounds(a: InkPoint, b: InkPoint, style: StrokeStyle): Bounds;
  highlight(a: ScreenPoint, b: ScreenPoint, style: StrokeStyle): TextHighlight | null;
  addShape(shape: InkShape): void;
  addTextHighlight(highlight: TextHighlight): void;
  requestText(bounds: Bounds, style: StrokeStyle): void;
  setPreview(preview: ToolPreview | null): void;
  repaint(): void;
}

export class ToolInput {
  private activeId: number | null = null;
  private start: InkPoint | null = null;
  private screenStart: ScreenPoint = { x: 0, y: 0 };
  private style: StrokeStyle | null = null;
  private tool: Tool | null = null;
  private gesture: GestureGuard;

  constructor(private canvas: HTMLCanvasElement, private context: ToolInputContext) {
    this.gesture = new GestureGuard(canvas, () => this.restingTouchAction());
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onCancel);
    canvas.addEventListener("lostpointercapture", this.onCancel);
    this.syncTouchAction();
  }

  syncTouchAction() {
    if (this.activeId === null && !this.gesture.passedThrough) this.canvas.style.touchAction = this.restingTouchAction();
  }
  private restingTouchAction() {
    return allowsPointer(this.context.inputMode(), "touch", this.context.penSeen()) ? "none" : "pan-x pan-y pinch-zoom";
  }
  private onDown = (event: PointerEvent) => {
    if (event.pointerType === "pen") this.context.markPenSeen();
    const style = this.context.currentStyle();
    if (!this.isTool(style.tool)) return;
    const allowed = allowsPointer(this.context.inputMode(), event.pointerType, this.context.penSeen());
    if (this.activeId !== null || allowed) {
      if (this.gesture.add(event.pointerId)) {
        this.reset();
        return;
      }
    }
    const point = allowed && !this.gesture.passedThrough ? this.context.toPoint(event) : null;
    if (!point) {
      this.gesture.remove(event.pointerId);
      return;
    }
    event.preventDefault(); event.stopPropagation();
    this.activeId = event.pointerId;
    this.start = point;
    this.screenStart = { x: event.clientX, y: event.clientY };
    this.style = style;
    this.tool = style.tool;
    this.canvas.style.touchAction = "none";
    this.canvas.setPointerCapture(event.pointerId);
    this.update(event, point);
  };

  private onMove = (event: PointerEvent) => {
    if (this.gesture.passedThrough || event.pointerId !== this.activeId) return;
    const point = this.context.toPoint(event);
    if (!point) return;
    event.preventDefault();
    this.update(event, point);
  };

  private onUp = (event: PointerEvent) => {
    if (this.gesture.passedThrough) return;
    this.gesture.remove(event.pointerId);
    if (event.pointerId !== this.activeId || !this.start || !this.style || !this.tool) return;
    const point = this.context.toPoint(event) ?? this.start;
    event.preventDefault();
    if (this.tool === "text-highlighter") this.commitHighlight(event);
    else if (this.tool === "text") this.context.requestText(this.context.makeTextBounds(this.start, point, this.style), this.style);
    else {
      const shape = shapeFromDrag(this.tool, this.start, point, this.style);
      if (shape) this.context.addShape(shape);
    }
    this.reset();
  };

  private onCancel = (event: PointerEvent) => {
    if (this.gesture.passedThrough) return;
    this.gesture.remove(event.pointerId);
    if (event.pointerId === this.activeId) this.reset();
  };

  private update(event: PointerEvent, point: InkPoint) {
    if (!this.start || !this.style || !this.tool) return;
    if (this.tool === "text-highlighter") {
      this.context.setPreview({ highlight: this.context.highlight(this.screenStart,
        { x: event.clientX, y: event.clientY }, this.style) });
    } else if (this.tool === "text") {
      const bounds = this.context.makeTextBounds(this.start, point, this.style);
      const text: InkText = { lines: ["Text"], color: this.style.color, opacity: this.style.opacity,
        fontSize: this.style.fontSize ?? 14, bounds };
      this.context.setPreview({ text });
    } else this.context.setPreview({ shape: shapeFromDrag(this.tool, this.start, point, this.style) });
    this.context.repaint();
  }
  private commitHighlight(event: PointerEvent) {
    if (!this.style) return;
    const highlight = this.context.highlight(this.screenStart, { x: event.clientX, y: event.clientY }, this.style);
    if (highlight) this.context.addTextHighlight(highlight);
  }
  private isTool(tool: Tool): boolean {
    return tool === "rectangle" || tool === "ellipse" || tool === "text" || tool === "text-highlighter";
  }
  private reset() {
    const id = this.activeId;
    this.activeId = null;
    this.start = null;
    this.style = null;
    this.tool = null;
    this.context.setPreview(null);
    if (id !== null && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    this.context.repaint();
  }

  destroy() {
    this.reset();
    this.gesture.destroy();
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onCancel);
    this.canvas.removeEventListener("lostpointercapture", this.onCancel);
  }
}
