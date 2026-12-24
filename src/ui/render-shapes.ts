import type { PageViewport } from "../core/geometry";
import type { InkShape } from "../core/types";

export function drawShapes(ctx: CanvasRenderingContext2D, view: PageViewport, shapes: InkShape[]): void {
  for (const shape of shapes) {
    ctx.save();
    ctx.globalAlpha = shape.opacity;
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = Math.max(0.1, shape.width * view.scale);
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (shape.shape === "rectangle") rectanglePath(ctx, view, shape);
    else ellipsePath(ctx, view, shape);
    ctx.stroke();
    ctx.restore();
  }
}

function rectanglePath(ctx: CanvasRenderingContext2D, view: PageViewport, shape: InkShape): void {
  const [x0, y0, x1, y1] = shape.bounds;
  const points = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    .map(([x, y]) => view.convertToViewportPoint(x, y));
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function ellipsePath(ctx: CanvasRenderingContext2D, view: PageViewport, shape: InkShape): void {
  const [x0, y0, x1, y1] = shape.bounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = (x1 - x0) / 2;
  const ry = (y1 - y0) / 2;
  for (let index = 0; index <= 64; index++) {
    const angle = index / 64 * Math.PI * 2;
    const point = view.convertToViewportPoint(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry);
    if (index === 0) ctx.moveTo(...point);
    else ctx.lineTo(...point);
  }
  ctx.closePath();
}
