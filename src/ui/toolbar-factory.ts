import type { InkSettings } from "../core/settings";
import type { StrokeStyle } from "../core/types";
import type { PdfSession } from "./session";
import { InkToolbar } from "./toolbar";

export interface ToolbarFactoryOptions {
  getStyle(): StrokeStyle;
  setStyle(style: StrokeStyle): void;
  getSession(): PdfSession | undefined;
  settings: InkSettings;
  onSettings(patch: Partial<InkSettings>): void;
}

export function createInkToolbar(options: ToolbarFactoryOptions): InkToolbar {
  return new InkToolbar({
    getStyle: options.getStyle,
    setStyle: options.setStyle,
    undo: () => options.getSession()?.undo(),
    redo: () => options.getSession()?.redo(),
    canUndo: () => options.getSession()?.canUndo() ?? false,
    canRedo: () => options.getSession()?.canRedo() ?? false,
    position: options.settings.toolbarPosition,
    collapsed: options.settings.toolbarCollapsed,
    onPosition: (toolbarPosition) => options.onSettings({ toolbarPosition }),
    onCollapsed: (toolbarCollapsed) => options.onSettings({ toolbarCollapsed })
  });
}
