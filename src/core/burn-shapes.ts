import type { PDFDocument, PDFPage } from "pdf-lib";
import { padBounds } from "./items";
import { colorComponents } from "./pdf-color";
import type { InkShape } from "./types";

export function burnShapes(document: PDFDocument, page: PDFPage, shapes: InkShape[]): void {
  for (const shape of shapes) {
    const annotation = document.context.obj({
      Type: "Annot",
      Subtype: shape.shape === "rectangle" ? "Square" : "Circle",
      Rect: padBounds(shape.bounds, shape.width),
      C: colorComponents(shape.color),
      BS: { W: shape.width, S: "S" },
      CA: shape.opacity,
      IC: [],
      F: 4
    });
    page.node.addAnnot(document.context.register(annotation));
  }
}
