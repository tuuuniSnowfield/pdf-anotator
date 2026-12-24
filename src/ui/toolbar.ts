import type { Tool } from "../core/types";
import { ControlOptions, createControls } from "./toolbar-controls";

export interface ToolbarOptions extends ControlOptions {
  canUndo(): boolean;
  canRedo(): boolean;
}

export class InkToolbar {
  readonly element = document.createElement("div");
  private undoButton: HTMLButtonElement;
  private redoButton: HTMLButtonElement;
  private widthInput: HTMLInputElement;
  private widthRow: HTMLElement;
  private fontSizeInput: HTMLInputElement;
  private fontRow: HTMLElement;
  private toolButtons: Map<Tool, HTMLButtonElement>;
  private colorButtons: Map<string, HTMLButtonElement>;

  constructor(host: HTMLElement, private options: ToolbarOptions) {
    const controls = createControls({ ...options, onChange: () => this.refresh() });
    this.toolButtons = controls.toolButtons;
    this.colorButtons = controls.colorButtons;
    this.undoButton = controls.undoButton;
    this.redoButton = controls.redoButton;
    this.widthInput = controls.widthInput;
    this.widthRow = controls.widthRow;
    this.fontSizeInput = controls.fontSizeInput;
    this.fontRow = controls.fontRow;
    this.element.className = "ink-toolbar";
    this.element.setAttribute("role", "toolbar");
    this.element.setAttribute("aria-label", "Ink on PDF");
    this.element.appendChild(controls.element);
    host.prepend(this.element);
    this.refresh();
  }

  refresh() {
    const style = this.options.getStyle();
    for (const [tool, button] of this.toolButtons) button.classList.toggle("active", style.tool === tool);
    for (const [color, button] of this.colorButtons) button.classList.toggle("active", style.color === color);
    this.widthInput.value = String(style.width);
    this.widthRow.hidden = style.tool === "text" || style.tool === "text-highlighter";
    this.fontSizeInput.value = String(style.fontSize ?? 14);
    this.fontRow.hidden = style.tool !== "text";
    this.undoButton.disabled = !this.options.canUndo();
    this.redoButton.disabled = !this.options.canRedo();
  }

  destroy() {
    this.element.remove();
  }
}
