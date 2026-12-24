import { PDFDocument } from "pdf-lib";
import { burnHighlights } from "./burn-highlights";
import { burnInk } from "./burn-ink";
import { burnShapes } from "./burn-shapes";
import { burnTexts, fontForText } from "./burn-text";
import type { InkSidecar } from "./types";

export async function burnSidecar(pdfBytes: ArrayBuffer, sidecar: InkSidecar): Promise<Uint8Array> {
  const document = await PDFDocument.load(pdfBytes);
  const pages = document.getPages();
  const hasText = sidecar.pages.some((page) => page.texts.length > 0);
  const font = hasText ? await fontForText(document) : null;
  for (const inkPage of sidecar.pages) {
    const page = pages[inkPage.page - 1];
    if (!page) throw new Error(`Sidecar page ${inkPage.page} does not exist in ${sidecar.pdf}`);
    burnHighlights(document, page, inkPage.highlights);
    burnInk(document, page, inkPage.strokes);
    burnShapes(document, page, inkPage.shapes);
    if (font) burnTexts(document, page, inkPage.texts, font);
  }
  return document.save();
}
