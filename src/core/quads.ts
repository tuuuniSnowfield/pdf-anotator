import type { PageViewport } from "./geometry";

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function quadForRect(rect: RectLike, canvas: RectLike, view: PageViewport): number[] {
  const point = (x: number, y: number) => view.convertToPdfPoint(x - canvas.left, y - canvas.top);
  const topLeft = point(rect.left, rect.top);
  const topRight = point(rect.right, rect.top);
  const bottomLeft = point(rect.left, rect.bottom);
  const bottomRight = point(rect.right, rect.bottom);
  return [...topLeft, ...topRight, ...bottomLeft, ...bottomRight];
}
