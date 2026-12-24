import { allowsPointer } from "../core/input";
import { isStrokeTool } from "../core/style";
import type { InkPoint, InkStroke, InputMode, StrokeStyle } from "../core/types";
import { GestureGuard } from "./gesture";

export interface InputContext {
  toPoint(event: PointerEvent): InkPoint | null;
  currentStyle(): StrokeStyle;
  addStroke(stroke: InkStroke): void;
  eraseAt(point: InkPoint, radius: number): void;
  setActiveStroke(stroke: InkStroke | null): void;
  repaint(): void;
  inputMode(): InputMode;
  penSeen(): boolean;
  markPenSeen(): void;
}

export class InkInput {
  private activeId: number | null = null;
  private stroke: InkStroke | null = null;
  private style: StrokeStyle | null = null;
  private mode: "draw" | "erase" = "draw";
  private temporary = false;
  private gesture: GestureGuard;

  constructor(private canvas: HTMLCanvasElement, private context: InputContext) {
    this.gesture = new GestureGuard(canvas, () => this.restingTouchAction());
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onCancel);
    canvas.addEventListener("lostpointercapture", this.onLostCapture);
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
    if (!isStrokeTool(style.tool)) return;
    const allowed = allowsPointer(this.context.inputMode(), event.pointerType, this.context.penSeen());
    if (this.activeId !== null || allowed) {
      if (this.gesture.add(event.pointerId)) {
        this.cancel();
        return;
      }
    }
    if (!allowed || this.gesture.passedThrough) return;
    const point = this.context.toPoint(event);
    if (!point) {
      this.gesture.remove(event.pointerId);
      return;
    }
    this.canvas.style.touchAction = "none";
    event.preventDefault(); event.stopPropagation();
    this.activeId = event.pointerId;
    this.canvas.setPointerCapture(event.pointerId);
    this.style = style;
    this.temporary = style.tool === "pen" && event.buttons === 32;
    this.mode = style.tool === "eraser" || this.temporary ? "erase" : "draw";
    if (this.mode === "erase") this.context.eraseAt(point, style.width);
    else this.startStroke(point);
    this.context.repaint();
  };

  private startStroke(point: InkPoint) {
    const style = this.style!;
    this.stroke = {
      tool: style.tool === "highlighter" ? "highlighter" : "pen",
      color: style.color, width: style.width, opacity: style.opacity, points: [point]
    };
    this.context.setActiveStroke(this.stroke);
  }
  private onMove = (event: PointerEvent) => {
    if (this.gesture.passedThrough || event.pointerId !== this.activeId) return;
    const point = this.context.toPoint(event);
    if (!point) return;
    event.preventDefault();
    const style = this.style ?? this.context.currentStyle();
    if (this.mode === "draw" && style.tool === "pen" && event.buttons === 32) {
      this.stroke = null;
      this.context.setActiveStroke(null);
      this.mode = "erase";
      this.temporary = true;
    }
    if (this.mode === "erase") {
      this.context.eraseAt(point, style.width);
      if (this.temporary && event.buttons !== 32 && style.tool === "pen") {
        this.mode = "draw";
        this.temporary = false;
        this.startStroke(point);
      }
    } else if (this.stroke) this.stroke.points.push(point);
    this.context.repaint();
  };

  private onUp = (event: PointerEvent) => {
    if (this.gesture.passedThrough) return;
    this.gesture.remove(event.pointerId);
    if (event.pointerId !== this.activeId) return;
    const point = this.context.toPoint(event);
    if (point && this.mode === "erase") this.context.eraseAt(point, this.style?.width ?? 1);
    if (point && this.mode === "draw") this.stroke?.points.push(point);
    this.finish(true);
  };

  private onCancel = (event: PointerEvent) => {
    if (this.gesture.passedThrough) return;
    this.gesture.remove(event.pointerId);
    if (event.pointerId === this.activeId) this.cancel();
  };

  private onLostCapture = (event: PointerEvent) => {
    if (this.gesture.passedThrough) return;
    this.gesture.remove(event.pointerId);
    if (event.pointerId === this.activeId) this.cancel();
  };

  cancel() { this.finish(false); }

  private finish(save: boolean) {
    const id = this.activeId;
    const stroke = this.stroke;
    const mode = this.mode;
    this.activeId = null;
    this.stroke = null;
    this.style = null;
    this.temporary = false;
    this.context.setActiveStroke(null);
    if (id !== null && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    if (save && mode === "draw" && stroke && stroke.points.length > 0) this.context.addStroke(stroke);
    this.context.repaint();
  }

  destroy() {
    this.cancel();
    this.gesture.destroy();
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onCancel);
    this.canvas.removeEventListener("lostpointercapture", this.onLostCapture);
  }
}
