export class GestureGuard {
  private pointers = new Set<number>();
  private passed = false;

  constructor(private canvas: HTMLCanvasElement, private restingTouchAction: () => string) {}

  get passedThrough() { return this.passed; }

  add(id: number): boolean {
    const second = this.pointers.size > 0 && !this.pointers.has(id);
    this.pointers.add(id);
    if (second) this.startPassThrough();
    return second;
  }

  remove(id: number) {
    this.pointers.delete(id);
    if (this.pointers.size === 0) {
      if (this.passed) this.stopPassThrough();
      else this.canvas.style.touchAction = this.restingTouchAction();
    }
  }

  private startPassThrough() {
    if (this.passed) return;
    this.passed = true;
    this.canvas.style.pointerEvents = "none";
    this.canvas.style.touchAction = "pan-x pan-y pinch-zoom";
    window.addEventListener("pointerup", this.onWindowUp, true);
    window.addEventListener("pointercancel", this.onWindowUp, true);
  }

  private onWindowUp = (event: PointerEvent) => {
    if (this.pointers.has(event.pointerId)) this.remove(event.pointerId);
  };

  private stopPassThrough() {
    this.passed = false;
    this.canvas.style.pointerEvents = "auto";
    this.canvas.style.touchAction = this.restingTouchAction();
    window.removeEventListener("pointerup", this.onWindowUp, true);
    window.removeEventListener("pointercancel", this.onWindowUp, true);
  }

  destroy() {
    if (this.passed) this.stopPassThrough();
    this.pointers.clear();
  }
}
