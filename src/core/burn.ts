import { PDFDocument } from "pdf-lib";
import type { InkSidecar, InkStroke } from "./types";

export async function burnSidecar(pdfBytes: ArrayBuffer, sidecar: InkSidecar): Promise<Uint8Array> {
  const document = await PDFDocument.load(pdfBytes);
  const pages = document.getPages();
  for (const inkPage of sidecar.pages) {
    const page = pages[inkPage.page - 1];
    if (!page) throw new Error(`Sidecar page ${inkPage.page} does not exist in ${sidecar.pdf}`);
    for (const stroke of inkPage.strokes) {
      const annotation = document.context.obj({
        Type: "Annot",
        Subtype: "Ink",
        Rect: strokeBounds(stroke),
        InkList: [stroke.points.flatMap((point) => [point[0], point[1]])],
        C: colorComponents(stroke.color),
        BS: { W: stroke.width, S: "S" },
        CA: stroke.opacity,
        F: 4
      });
      page.node.addAnnot(document.context.register(annotation));
    }
  }
  return document.save();
}

function strokeBounds(stroke: InkStroke): [number, number, number, number] {
  if (stroke.points.length === 0) throw new Error("Cannot export an empty stroke");
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of stroke.points) {
    minX = Math.min(minX, point[0]);
    minY = Math.min(minY, point[1]);
    maxX = Math.max(maxX, point[0]);
    maxY = Math.max(maxY, point[1]);
  }
  const padding = stroke.width / 2;
  return [minX - padding, minY - padding, maxX + padding, maxY + padding];
}

function colorComponents(color: string): [number, number, number] {
  const hex = color.replace(/^#/, "");
  if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) {
    throw new Error(`Unsupported ink color: ${color}`);
  }
  const full = hex.length === 3 ? [...hex].map((part) => part + part).join("") : hex;
  return [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16) / 255) as [number, number, number];
}
