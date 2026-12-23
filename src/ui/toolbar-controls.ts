import type { StrokeStyle, Tool } from "../core/types";
import { makeButton, makeRow } from "./dom";

export interface ControlOptions {
  getStyle(): StrokeStyle;
  setStyle(style: StrokeStyle): void;
  undo(): void;
  redo(): void;
  onChange?(): void;
}

export interface Controls {
  element: HTMLElement;
  toolButtons: Map<Tool, HTMLButtonElement>;
  colorButtons: Map<string, HTMLButtonElement>;
  undoButton: HTMLButtonElement;
  redoButton: HTMLButtonElement;
  widthInput: HTMLInputElement;
}

const COLORS = ["#d20f39", "#1769aa", "#188038", "#f2b600", "#202124"];

export function createControls(options: ControlOptions): Controls {
  const element = makeRow("ink-toolbar-controls");
  const tools = makeRow("ink-toolbar-row");
  const toolButtons = new Map<Tool, HTMLButtonElement>();
  for (const [tool, label] of [["pen", "Pen"], ["highlighter", "Highlighter"], ["eraser", "Eraser"]] as const) {
    const button = makeButton(label, () => {
      options.setStyle({ ...options.getStyle(), tool, opacity: tool === "highlighter" ? 0.35 : 1 });
      options.onChange?.();
    });
    button.setAttribute("aria-label", `${label} tool`);
    toolButtons.set(tool, button);
    tools.appendChild(button);
  }
  const undoButton = makeButton("Undo", () => options.undo());
  const redoButton = makeButton("Redo", () => options.redo());
  tools.append(undoButton, redoButton);
  const colors = makeRow("ink-toolbar-row ink-color-row");
  const colorButtons = new Map<string, HTMLButtonElement>();
  for (const color of COLORS) {
    const button = makeButton("●", () => {
      options.setStyle({ ...options.getStyle(), color });
      options.onChange?.();
    }, "ink-color-dot");
    button.style.backgroundColor = color;
    button.setAttribute("aria-label", `Ink color ${color}`);
    colorButtons.set(color, button);
    colors.appendChild(button);
  }
  const widthRow = makeRow("ink-toolbar-row ink-width-row");
  const label = document.createElement("label");
  label.textContent = "Width";
  const widthInput = document.createElement("input");
  widthInput.type = "range";
  widthInput.min = "1";
  widthInput.max = "20";
  widthInput.step = "0.5";
  widthInput.setAttribute("aria-label", "Ink width");
  widthInput.addEventListener("input", () => {
    options.setStyle({ ...options.getStyle(), width: Number(widthInput.value) });
  });
  widthRow.append(label, widthInput);
  element.append(tools, colors, widthRow);
  return { element, toolButtons, colorButtons, undoButton, redoButton, widthInput };
}
