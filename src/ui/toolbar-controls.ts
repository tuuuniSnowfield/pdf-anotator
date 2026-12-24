import { styleForTool } from "../core/style";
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
  widthRow: HTMLElement;
  fontSizeInput: HTMLInputElement;
  fontRow: HTMLElement;
}

const COLORS = ["#d20f39", "#1769aa", "#188038", "#f2b600", "#202124"];
const TOOLS: [Tool, string][] = [
  ["pen", "Pen"], ["highlighter", "Marker"], ["text-highlighter", "Text mark"],
  ["rectangle", "Rect"], ["ellipse", "Ellipse"], ["text", "Text"], ["eraser", "Erase"]
];

export function createControls(options: ControlOptions): Controls {
  const element = makeRow("ink-toolbar-controls");
  const tools = makeRow("ink-toolbar-row");
  const toolButtons = new Map<Tool, HTMLButtonElement>();
  for (const [tool, label] of TOOLS) {
    const button = makeButton(label, () => {
      options.setStyle(styleForTool(options.getStyle(), tool));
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
  const fontRow = makeRow("ink-toolbar-row ink-font-row");
  const fontLabel = document.createElement("label");
  fontLabel.textContent = "Font size";
  const fontSizeInput = numberInput("Font size", "6", "72", "1");
  fontSizeInput.addEventListener("input", () => {
    options.setStyle({ ...options.getStyle(), fontSize: Number(fontSizeInput.value) });
  });
  fontRow.append(fontLabel, fontSizeInput);
  element.append(tools, colors, widthRow, fontRow);
  return { element, toolButtons, colorButtons, undoButton, redoButton,
    widthInput, widthRow, fontSizeInput, fontRow };
}

function numberInput(label: string, min: string, max: string, step: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "number";
  input.min = min;
  input.max = max;
  input.step = step;
  input.setAttribute("aria-label", label);
  return input;
}
