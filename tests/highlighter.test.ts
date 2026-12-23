import { PDFArray, PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { burnSidecar } from "../src/core/burn";
import { addStroke, emptySidecar } from "../src/core/schema";
import type { InkStroke } from "../src/core/types";

const first: InkStroke = {
  tool: "highlighter", color: "#f2b600", width: 12, opacity: 0.35,
  points: [[0, 0, 1], [100, 0, 1]]
};

describe("highlighter export compositing", () => {
  it("groups same-style paths into one native Ink annotation", async () => {
    const document = await PDFDocument.create();
    document.addPage([200, 200]);
    const source = await document.save();
    let data = addStroke(emptySidecar("notes.pdf"), 1, first);
    data = addStroke(data, 1, { ...first, points: [[0, 10, 1], [100, 10, 1]] });
    const output = await burnSidecar(source.slice().buffer as ArrayBuffer, data);
    const exported = await PDFDocument.load(output);
    const annotations = exported.getPage(0).node.Annots();
    expect(annotations?.size()).toBe(1);
    const annotation = annotations!.lookup(0, PDFDict);
    const paths = annotation.lookup(PDFName.of("InkList"), PDFArray);
    expect(paths.size()).toBe(2);
  });
});
