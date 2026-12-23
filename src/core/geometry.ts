import type { PageMetrics } from "./types";

export type Transform = [number, number, number, number, number, number];

export class PageViewport {
  readonly transform: Transform;
  readonly width: number;
  readonly height: number;
  readonly scale: number;

  constructor(viewBox: [number, number, number, number], scale: number, rotation = 0) {
    const [x0, y0, x1, y1] = viewBox;
    const width = x1 - x0;
    const height = y1 - y0;
    const angle = ((rotation % 360) + 360) % 360;
    const r = [0, 90, 180, 270].includes(angle) ? angle : 0;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    let t: Transform = [scale, 0, 0, -scale, 0, 0];
    if (r === 90) t = [0, scale, scale, 0, 0, 0];
    if (r === 180) t = [-scale, 0, 0, scale, 0, 0];
    if (r === 270) t = [0, -scale, -scale, 0, 0, 0];
    t[4] = -cx * t[0] - cy * t[2];
    t[5] = -cx * t[1] - cy * t[3];
    if (r === 0 || r === 180) {
      t[4] += width * scale / 2;
      t[5] += height * scale / 2;
    } else {
      t[4] += height * scale / 2;
      t[5] += width * scale / 2;
    }
    this.transform = t;
    this.scale = scale;
    this.width = (r % 180 === 0 ? width : height) * scale;
    this.height = (r % 180 === 0 ? height : width) * scale;
  }

  convertToViewportPoint(x: number, y: number): [number, number] {
    const t = this.transform;
    return [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]];
  }

  convertToPdfPoint(x: number, y: number): [number, number] {
    const t = this.transform;
    const determinant = t[0] * t[3] - t[1] * t[2];
    const dx = x - t[4];
    const dy = y - t[5];
    return [(t[3] * dx - t[2] * dy) / determinant,
      (t[0] * dy - t[1] * dx) / determinant];
  }
}

export function viewportForRect(metrics: PageMetrics, width: number): PageViewport {
  const [x0, y0, x1, y1] = metrics.viewBox;
  const rotated = Math.abs(metrics.rotation % 180) === 90;
  const baseWidth = rotated ? y1 - y0 : x1 - x0;
  if (width <= 0 || baseWidth <= 0) throw new Error("Invalid PDF page dimensions");
  return new PageViewport(metrics.viewBox, width / baseWidth, metrics.rotation);
}
