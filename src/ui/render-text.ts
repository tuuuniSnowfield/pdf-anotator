import type { PageViewport } from "../core/geometry";
import type { InkText } from "../core/types";

export function drawTexts(ctx: CanvasRenderingContext2D, view: PageViewport, texts: InkText[]): void {
  for (const text of texts) {
    const [x0, y0, x1, y1] = text.bounds;
    const origin = view.convertToViewportPoint(x0, y1);
    const angle = Math.atan2(view.transform[1], view.transform[0]);
    const size = text.fontSize * view.scale;
    ctx.save();
    ctx.translate(...origin);
    ctx.rotate(angle);
    ctx.globalAlpha = text.opacity;
    ctx.fillStyle = text.color;
    ctx.font = `${size}px sans-serif`;
    ctx.textBaseline = "top";
    ctx.beginPath();
    ctx.rect(0, 0, (x1 - x0) * view.scale, (y1 - y0) * view.scale);
    ctx.clip();
    text.lines.forEach((line, index) => {
      ctx.fillText(line, 2, 2 + index * size * 1.25, Math.max(1, (x1 - x0) * view.scale - 4));
    });
    ctx.restore();
  }
}
