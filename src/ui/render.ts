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
    ctx.beginPath();
    ctx.arc(points[0][0], points[0][1], stroke.width * view.scale / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (let i = 1; i < points.length; i++) {
    const pressure = (stroke.points[i - 1][2] + stroke.points[i][2]) / 2;
    ctx.beginPath();
    ctx.moveTo(...points[i - 1]);
    ctx.lineTo(...points[i]);
    ctx.lineWidth = Math.max(0.1, stroke.width * view.scale * (0.25 + pressure * 0.75));
    ctx.stroke();
  }
}
