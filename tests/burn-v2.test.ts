import { PDFArray, PDFDict, PDFDocument, PDFName, PDFStream, PDFString } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { burnSidecar } from "../src/core/burn";
import { addShape, addText, addTextHighlight, emptySidecar } from "../src/core/schema";

async function fixture() {
  const document = await PDFDocument.create();
  document.addPage([300, 300]);
  const bytes = await document.save();
  let data = emptySidecar("notes.pdf");
  data = addShape(data, 1, { shape: "rectangle", color: "#1769aa", width: 2, opacity: 1, bounds: [20, 20, 80, 60] });
  data = addShape(data, 1, { shape: "ellipse", color: "#188038", width: 3, opacity: 0.8, bounds: [100, 20, 160, 60] });
  data = addTextHighlight(data, 1, { color: "#f2b600", opacity: 0.35,
    quads: [20, 100, 120, 100, 20, 80, 120, 80] });
  data = addText(data, 1, { lines: ["Hello", "world"], color: "#202124", opacity: 1,
    fontSize: 14, bounds: [20, 150, 180, 220] });
  return { source: bytes.slice().buffer as ArrayBuffer, data };
}

describe("version-2 native PDF export", () => {
  it("writes shapes, text highlights, and FreeText with an appearance", async () => {
    const { source, data } = await fixture();
    const output = await burnSidecar(source, data);
    const document = await PDFDocument.load(output);
    const annotations = document.getPage(0).node.Annots()!;
    expect(annotations.size()).toBe(4);
    const items = Array.from({ length: annotations.size() }, (_, index) => annotations.lookup(index, PDFDict));
    const subtypes = items.map((item) => item.lookup(PDFName.of("Subtype"), PDFName).toString());
    expect(subtypes).toEqual(["/Highlight", "/Square", "/Circle", "/FreeText"]);
    const highlight = items[0];
    expect(highlight.lookup(PDFName.of("QuadPoints"), PDFArray).size()).toBe(8);
    const text = items[3];
    expect(text.lookup(PDFName.of("Contents"), PDFString).decodeText()).toBe("Hello\nworld");
    expect(text.lookup(PDFName.of("AP"), PDFDict).get(PDFName.of("N"))).toBeDefined();
    const appearance = text.lookup(PDFName.of("AP"), PDFDict).lookup(PDFName.of("N"), PDFStream);
    expect(appearance.getContentsString()).toContain(" Tz");
  });
});
