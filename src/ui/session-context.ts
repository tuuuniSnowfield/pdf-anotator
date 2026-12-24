import type { App } from "obsidian";
import { addShape, addStroke, addText, addTextHighlight, eraseStrokeAt } from "../core/schema";
import type { InkSidecar, OverlayContext } from "../core/types";
import type { SessionOptions } from "./session-options";
import { TextPromptModal } from "./text-prompt";

export function createSessionContext(app: App, options: SessionOptions,
  value: () => InkSidecar, commit: (next: InkSidecar) => void): OverlayContext {
  const page = (number: number) => value().pages.find((item) => item.page === number);
  return {
    getStrokes: (number) => page(number)?.strokes ?? [],
    getShapes: (number) => page(number)?.shapes ?? [],
    getTexts: (number) => page(number)?.texts ?? [],
    getHighlights: (number) => page(number)?.highlights ?? [],
    addStroke: (number, stroke) => commit(addStroke(value(), number, stroke)),
    addShape: (number, shape) => commit(addShape(value(), number, shape)),
    addText: (number, text) => commit(addText(value(), number, text)),
    addTextHighlight: (number, highlight) => commit(addTextHighlight(value(), number, highlight)),
    eraseAt: (number, point, radius) => commit(eraseStrokeAt(value(), number, point, radius)),
    currentStyle: () => options.style?.() ?? {
      tool: "pen", color: "#d20f39", width: 2.5, opacity: 1, fontSize: 14
    },
    promptText: () => new Promise((resolve) => new TextPromptModal(app, resolve).open()),
    inputMode: () => options.inputMode?.() ?? "auto",
    penSeen: () => options.penSeen?.() ?? false,
    markPenSeen: () => options.markPenSeen?.()
  };
}
