import type { ToolbarPosition } from "../core/settings";
import type { Tool } from "../core/types";
import { makeButton } from "./dom";
import { ControlOptions, createControls } from "./toolbar-controls";

export interface ToolbarOptions extends ControlOptions {
  canUndo(): boolean;
  canRedo(): boolean;
  position: ToolbarPosition;
  collapsed: boolean;
  onPosition(position: ToolbarPosition): void;
  onCollapsed(collapsed: boolean): void;
}

export class InkToolbar {
  private root = document.createElement("div");
  private panel = document.createElement("div");
  private fab: HTMLButtonElement;
  private undoButton: HTMLButtonElement;
  private redoButton: HTMLButtonElement;
  private widthInput: HTMLInputElement;
  private toolButtons: Map<Tool, HTMLButtonElement>;
  private colorButtons: Map<string, HTMLButtonElement>;
  private position: ToolbarPosition;
  private collapsed: boolean;
  private drag: { id: number; x: number; y: number; left: number; top: number } | null = null;

  constructor(private options: ToolbarOptions) {
    this.position = { ...options.position };
    this.collapsed = options.collapsed;
    this.root.className = "ink-toolbar";
    this.panel.className = "ink-toolbar-panel";
    this.fab = makeButton("✒", () => this.setCollapsed(!this.collapsed), "ink-toolbar-fab");
    this.fab.setAttribute("aria-label", "Toggle Ink on PDF toolbar");
    const controls = createControls({ ...options, onChange: () => this.refresh() });
    this.toolButtons = controls.toolButtons;
    this.colorButtons = controls.colorButtons;
    this.undoButton = controls.undoButton;
    this.redoButton = controls.redoButton;
    this.widthInput = controls.widthInput;
    this.root.append(this.fab, this.panel);
    this.panel.appendChild(controls.element);
    document.body.appendChild(this.root);
    this.root.addEventListener("pointerdown", this.onDragStart);
    this.root.addEventListener("pointermove", this.onDragMove);
    this.root.addEventListener("pointerup", this.onDragEnd);
    this.root.addEventListener("pointercancel", this.onDragEnd);
    this.applyPosition();
    this.applyCollapsed();
    this.refresh();
  }

  refresh() {
    const style = this.options.getStyle();
    for (const [tool, button] of this.toolButtons) button.classList.toggle("active", style.tool === tool);
    for (const [color, button] of this.colorButtons) button.classList.toggle("active", style.color === color);
    this.widthInput.value = String(style.width);
    this.undoButton.disabled = !this.options.canUndo();
    this.redoButton.disabled = !this.options.canRedo();
  }

  setVisible(visible: boolean) { this.root.hidden = !visible; }

  private setCollapsed(collapsed: boolean) {
    this.collapsed = collapsed;
    this.options.onCollapsed(collapsed);
    this.applyCollapsed();
  }

  private applyCollapsed() {
    this.panel.hidden = this.collapsed;
    this.fab.textContent = this.collapsed ? "✒" : "−";
    this.root.classList.toggle("collapsed", this.collapsed);
  }

  private applyPosition() {
    this.root.style.left = `${this.position.x}px`;
    this.root.style.top = `${this.position.y}px`;
  }

  private onDragStart = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest("button, input")) return;
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      left: this.position.x, top: this.position.y };
    this.root.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  private onDragMove = (event: PointerEvent) => {
    if (!this.drag || event.pointerId !== this.drag.id) return;
    this.position = {
      x: Math.max(0, this.drag.left + event.clientX - this.drag.x),
      y: Math.max(0, this.drag.top + event.clientY - this.drag.y)
    };
    this.applyPosition();
  };

  private onDragEnd = (event: PointerEvent) => {
    if (!this.drag || event.pointerId !== this.drag.id) return;
    if (this.root.hasPointerCapture(event.pointerId)) this.root.releasePointerCapture(event.pointerId);
    this.drag = null;
    this.options.onPosition({ ...this.position });
  };

  destroy() {
    this.root.removeEventListener("pointerdown", this.onDragStart);
    this.root.removeEventListener("pointermove", this.onDragMove);
    this.root.removeEventListener("pointerup", this.onDragEnd);
    this.root.removeEventListener("pointercancel", this.onDragEnd);
    this.root.remove();
  }
}
