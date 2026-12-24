export type StrokeTool = "pen" | "highlighter";
export type Tool = StrokeTool | "eraser" | "rectangle" | "ellipse" | "text" | "text-highlighter";
export type InputMode = "auto" | "pen" | "finger";
export type InkPoint = [number, number, number];
export type Bounds = [number, number, number, number];

export interface InkStroke {
  tool: StrokeTool;
  color: string;
  width: number;
  opacity: number;
  points: InkPoint[];
}

export interface InkShape {
  shape: "rectangle" | "ellipse";
  color: string;
  width: number;
  opacity: number;
  bounds: Bounds;
}

export interface InkText {
  lines: string[];
  color: string;
  opacity: number;
  fontSize: number;
  bounds: Bounds;
}

export interface TextHighlight {
  color: string;
  opacity: number;
  quads: number[];
}

export type StrokeStyle = Omit<InkStroke, "points" | "tool"> & { tool: Tool; fontSize?: number };

export interface InkPage {
  page: number;
  strokes: InkStroke[];
  shapes: InkShape[];
  texts: InkText[];
  highlights: TextHighlight[];
}

export interface InkSidecar {
  version: 2;
  pdf: string;
  pages: InkPage[];
}

export interface PageMetrics {
  viewBox: [number, number, number, number];
  rotation: number;
}

export interface OverlayContext {
  getStrokes(page: number): InkStroke[];
  getShapes(page: number): InkShape[];
  getTexts(page: number): InkText[];
  getHighlights(page: number): TextHighlight[];
  addStroke(page: number, stroke: InkStroke): void;
  addShape(page: number, shape: InkShape): void;
  addText(page: number, text: InkText): void;
  addTextHighlight(page: number, highlight: TextHighlight): void;
  eraseAt(page: number, point: InkPoint, radius: number): void;
  currentStyle(): StrokeStyle;
  promptText(): Promise<string | null>;
  inputMode(): InputMode;
  penSeen(): boolean;
  markPenSeen(): void;
}
