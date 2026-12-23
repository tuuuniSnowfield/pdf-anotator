import type { PageViewport } from "../core/geometry";
import type { InkStroke } from "../core/types";

export function drawInkStroke(ctx: CanvasRenderingContext2D, view: PageViewport, stroke: InkStroke) {
  const points = stroke.points.map((p) => view.convertToViewportPoint(p[0], p[1]));
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.globalAlpha = stroke.opacity;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (points.length === 1) {
    const factor = stroke.tool === "pen" ? 0.25 + stroke.points[0][2] * 0.75 : 1;
    ctx.beginPath();
    ctx.arc(points[0][0], points[0][1], stroke.width * view.scale * factor / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (let i = 1; i < points.length; i++) {
    const pressure = (stroke.points[i - 1][2] + stroke.points[i][2]) / 2;
    const factor = stroke.tool === "pen" ? 0.25 + pressure * 0.75 : 1;
    ctx.beginPath();
    ctx.moveTo(...points[i - 1]);
    ctx.lineTo(...points[i]);
    ctx.lineWidth = Math.max(0.1, stroke.width * view.scale * factor);
    ctx.stroke();
  }
}

export function drawStrokes(ctx: CanvasRenderingContext2D, view: PageViewport,
  strokes: InkStroke[], width: number, height: number) {
  const groups = new Map<number, InkStroke[]>();
  for (const stroke of strokes) {
    if (stroke.tool !== "highlighter") {
      drawInkStroke(ctx, view, stroke);
      continue;
    }
    const group = groups.get(stroke.opacity) ?? [];
    group.push(stroke);
    groups.set(stroke.opacity, group);
  }
  for (const [opacity, group] of groups) {
    const buffer = document.createElement("canvas");
    buffer.width = ctx.canvas.width;
    buffer.height = ctx.canvas.height;
    const bufferCtx = buffer.getContext("2d");
    if (!bufferCtx) throw new Error("Canvas 2D is unavailable");
    bufferCtx.setTransform(ctx.getTransform());
    for (const stroke of group) drawInkStroke(bufferCtx, view, { ...stroke, opacity: 1 });
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(buffer, 0, 0, width, height);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
