import type { PDFDocument, PDFPage } from "pdf-lib";
import { colorComponents } from "./pdf-color";
import type { InkStroke } from "./types";

export function burnInk(document: PDFDocument, page: PDFPage, strokes: InkStroke[]): void {
  const groups = strokes.filter((stroke) => stroke.tool === "pen").map((stroke) => [stroke]);
  const highlighters = new Map<string, InkStroke[]>();
  for (const stroke of strokes) {
    if (stroke.tool !== "highlighter") continue;
    const key = `${stroke.color}/${stroke.width}/${stroke.opacity}`;
    const group = highlighters.get(key) ?? [];
    group.push(stroke);
    highlighters.set(key, group);
    if (group.length === 1) groups.push(group);
  }
  for (const group of groups) addAnnotation(document, page, group);
}

function addAnnotation(document: PDFDocument, page: PDFPage, strokes: InkStroke[]): void {
  const first = strokes[0];
  const annotation = document.context.obj({
    Type: "Annot", Subtype: "Ink", Rect: strokeBounds(strokes),
    InkList: strokes.map((stroke) => stroke.points.flatMap((point) => [point[0], point[1]])),
    C: colorComponents(first.color), BS: { W: first.width, S: "S" }, CA: first.opacity, F: 4
  });
  page.node.addAnnot(document.context.register(annotation));
}

function strokeBounds(strokes: InkStroke[]): [number, number, number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let padding = 0;
  for (const stroke of strokes) {
    if (stroke.points.length === 0) throw new Error("Cannot export an empty stroke");
    padding = Math.max(padding, stroke.width);
    for (const point of stroke.points) {
      minX = Math.min(minX, point[0]);
      minY = Math.min(minY, point[1]);
      maxX = Math.max(maxX, point[0]);
      maxY = Math.max(maxY, point[1]);
    }
  }
  return [minX - padding, minY - padding, maxX + padding, maxY + padding];
}
