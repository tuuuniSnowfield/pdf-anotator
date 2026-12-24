import type { PageViewport } from "../core/geometry";
import type { TextHighlight } from "../core/types";

export function drawHighlights(ctx: CanvasRenderingContext2D, view: PageViewport,
  highlights: TextHighlight[], width: number, height: number): void {
  const groups = new Map<string, TextHighlight[]>();
  for (const highlight of highlights) {
    const key = `${highlight.color}/${highlight.opacity}`;
    const group = groups.get(key) ?? [];
    group.push(highlight);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    const buffer = document.createElement("canvas");
    buffer.width = ctx.canvas.width;
    buffer.height = ctx.canvas.height;
    const bufferCtx = buffer.getContext("2d");
    if (!bufferCtx) throw new Error("Canvas 2D is unavailable");
    bufferCtx.setTransform(ctx.getTransform());
    bufferCtx.fillStyle = group[0].color;
    for (const highlight of group) drawQuads(bufferCtx, view, highlight.quads);
    ctx.save();
    ctx.globalAlpha = group[0].opacity;
    ctx.drawImage(buffer, 0, 0, width, height);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawQuads(ctx: CanvasRenderingContext2D, view: PageViewport, quads: number[]): void {
  for (let index = 0; index < quads.length; index += 8) {
    const points = [0, 2, 4, 6].map((offset) =>
      view.convertToViewportPoint(quads[index + offset], quads[index + offset + 1]));
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    ctx.lineTo(...points[1]);
    ctx.lineTo(...points[3]);
    ctx.lineTo(...points[2]);
    ctx.closePath();
    ctx.fill();
  }
}
