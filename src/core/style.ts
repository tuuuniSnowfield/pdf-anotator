import type { StrokeStyle, Tool } from "./types";

export function isStrokeTool(tool: Tool): boolean {
  return tool === "pen" || tool === "highlighter" || tool === "eraser";
}

export function styleForTool(style: StrokeStyle, tool: Tool): StrokeStyle {
  const marker = tool === "highlighter" || tool === "text-highlighter";
  return {
    ...style,
    tool,
    opacity: marker ? 0.35 : 1,
    width: tool === "highlighter" ? Math.max(12, style.width) : style.width,
    fontSize: style.fontSize ?? 14
  };
}
