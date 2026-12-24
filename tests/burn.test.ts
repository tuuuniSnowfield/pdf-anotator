import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { burnSidecar } from "../src/core/burn";
import { outputPath, pdfPathForSidecar } from "../src/core/export";
import { addStroke, emptySidecar } from "../src/core/schema";
import type { InkStroke } from "../src/core/types";

const pen: InkStroke = {
  tool: "pen", color: "#d20f39", width: 2.5, opacity: 1,
  points: [[10, 20, 0.5], [30, 40, 0.8]]
};
const highlight: InkStroke = {
  tool: "highlighter", color: "#f2b600", width: 12, opacity: 0.35,
  points: [[50, 60, 1], [80, 60, 1]]
};

async function makePdf(): Promise<ArrayBuffer> {
  const document = await PDFDocument.create();
  document.addPage([200, 300]);
  const bytes = await document.save();
  return bytes.slice().buffer as ArrayBuffer;
}

describe("native Ink PDF export", () => {
  it("writes InkList, color, width, and opacity annotations without changing the source", async () => {
    const source = await makePdf();
    const original = new Uint8Array(source.slice(0));
    let data = addStroke(emptySidecar("notes.pdf"), 1, pen);
    data = addStroke(data, 1, highlight);
    const output = await burnSidecar(source, data);
    expect(new Uint8Array(source)).toEqual(original);
    const document = await PDFDocument.load(output);
    const annotations = document.getPage(0).node.Annots();
    expect(annotations?.size()).toBe(2);
    const first = annotations!.lookup(0, PDFDict);
    expect(first.lookup(PDFName.of("Subtype"), PDFName).toString()).toBe("/Ink");
    const inkList = first.lookup(PDFName.of("InkList"), PDFArray);
    expect(inkList.lookup(0, PDFArray).lookup(0, PDFNumber).asNumber()).toBe(10);
    expect(first.lookup(PDFName.of("BS"), PDFDict).lookup(PDFName.of("W"), PDFNumber).asNumber()).toBe(2.5);
    const second = annotations!.lookup(1, PDFDict);
    expect(second.lookup(PDFName.of("CA"), PDFNumber).asNumber()).toBe(0.35);
    expect(second.lookup(PDFName.of("C"), PDFArray).lookup(0, PDFNumber).asNumber()).toBeCloseTo(0.949, 2);
    const rect = second.lookup(PDFName.of("Rect"), PDFArray);
    const height = rect.lookup(3, PDFNumber).asNumber() - rect.lookup(1, PDFNumber).asNumber();
    expect(height / 2).toBeGreaterThanOrEqual(highlight.width);
  });

  it("rejects a sidecar page missing from the PDF", async () => {
    const data = addStroke(emptySidecar("notes.pdf"), 2, pen);
    await expect(burnSidecar(await makePdf(), data)).rejects.toThrow("page 2");
  });
});

describe("export paths", () => {
  it("creates copies beside the source or in a vault folder", () => {
    expect(outputPath("folder/notes.pdf", "", "{name} annotated")).toBe("folder/notes annotated.pdf");
    expect(outputPath("folder/notes.pdf", "annotated/", "{name} annotated")).toBe("annotated/notes annotated.pdf");
    expect(pdfPathForSidecar("folder/notes.pdf.ink.json")).toBe("folder/notes.pdf");
  });

  it("rejects traversal and overwriting the source", () => {
    expect(() => outputPath("notes.pdf", "../outside", "{name}")).toThrow("inside the vault");
    expect(() => outputPath("notes.pdf", "", "{name}")).toThrow("must not overwrite");
  });
});
