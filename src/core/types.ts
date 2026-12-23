export type StrokeTool = "pen" | "highlighter";
export type Tool = StrokeTool | "eraser";
export type InputMode = "auto" | "pen" | "finger";
export type InkPoint = [number, number, number];

export interface InkStroke {
  tool: StrokeTool;
  color: string;
  width: number;
  opacity: number;
  points: InkPoint[];
}

export type StrokeStyle = Omit<InkStroke, "points" | "tool"> & { tool: Tool };

export interface InkPage {
  page: number;
  strokes: InkStroke[];
}

export interface InkSidecar {
  version: 1;
  pdf: string;
  pages: InkPage[];
}

export interface PageMetrics {
  viewBox: [number, number, number, number];
  rotation: number;
}

export interface OverlayContext {
  getStrokes(page: number): InkStroke[];
  addStroke(page: number, stroke: InkStroke): void;
  eraseAt(page: number, point: InkPoint, radius: number): void;
  currentStyle(): StrokeStyle;
  inputMode(): InputMode;
  penSeen(): boolean;
  markPenSeen(): void;
}
