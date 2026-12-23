import type { StrokeStyle } from "../core/types";
import type { PdfSession } from "./session";
import { InkToolbar } from "./toolbar";

export interface ToolbarFactoryOptions {
  host: HTMLElement;
  getStyle(): StrokeStyle;
  setStyle(style: StrokeStyle): void;
  getSession(): PdfSession | undefined;
}

export function createInkToolbar(options: ToolbarFactoryOptions): InkToolbar {
  return new InkToolbar(options.host, {
    getStyle: options.getStyle,
    setStyle: options.setStyle,
    undo: () => options.getSession()?.undo(),
    redo: () => options.getSession()?.redo(),
    canUndo: () => options.getSession()?.canUndo() ?? false,
    canRedo: () => options.getSession()?.canRedo() ?? false
  });
}
