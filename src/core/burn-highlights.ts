import type { PDFDocument, PDFPage } from "pdf-lib";
import { padBounds, quadBounds } from "./items";
import { colorComponents } from "./pdf-color";
import type { TextHighlight } from "./types";

export function burnHighlights(document: PDFDocument, page: PDFPage, highlights: TextHighlight[]): void {
  const groups = new Map<string, TextHighlight[]>();
  for (const highlight of highlights) {
    const key = `${highlight.color}/${highlight.opacity}`;
    const group = groups.get(key) ?? [];
    group.push(highlight);
    groups.set(key, group);
  }
  for (const group of groups.values()) addAnnotation(document, page, group);
}

function addAnnotation(document: PDFDocument, page: PDFPage, group: TextHighlight[]): void {
  const first = group[0];
  const quads = group.flatMap((highlight) => highlight.quads);
  const annotation = document.context.obj({
    Type: "Annot",
    Subtype: "Highlight",
    Rect: padBounds(quadBounds(quads), 1),
    QuadPoints: quads,
    C: colorComponents(first.color),
    CA: first.opacity,
    F: 4
  });
  page.node.addAnnot(document.context.register(annotation));
}
