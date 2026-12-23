import { PDFDocument } from "pdf-lib";
import type { PageMetrics } from "./types";

export async function readPageMetrics(data: ArrayBuffer): Promise<PageMetrics[]> {
  const document = await PDFDocument.load(data);
  return document.getPages().map((page) => {
    const box = page.getCropBox();
    return {
      viewBox: [box.x, box.y, box.x + box.width, box.y + box.height],
      rotation: page.getRotation().angle
    };
  });
}
