import { degrees, PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { burnSidecar } from "../src/core/burn";
import { PageViewport } from "../src/core/geometry";
import { readPageMetrics } from "../src/core/metrics";
import { addStroke, emptySidecar } from "../src/core/schema";
import type { InkStroke } from "../src/core/types";

const stroke: InkStroke = {
  tool: "pen", color: "#1769aa", width: 3, opacity: 1,
  points: [[40, 50, 0.5], [80, 90, 0.9]]
};

async function fixture(): Promise<ArrayBuffer> {
  const document = await PDFDocument.create();
  const rotated = document.addPage([400, 600]);
  rotated.setCropBox(20, 30, 300, 400);
  rotated.setRotation(degrees(90));
  document.addPage([200, 200]);
  const bytes = await document.save();
  return bytes.slice().buffer as ArrayBuffer;
}

describe("PDF integration fixtures", () => {
  it("reads crop boxes and rotation and round-trips PDF coordinates", async () => {
    const metrics = await readPageMetrics(await fixture());
    expect(metrics).toHaveLength(2);
    expect(metrics[0].viewBox).toEqual([20, 30, 320, 430]);
    expect(metrics[0].rotation).toBe(90);
    const viewport = new PageViewport(metrics[0].viewBox, 2, metrics[0].rotation);
    const screen = viewport.convertToViewportPoint(40, 50);
    const pdf = viewport.convertToPdfPoint(screen[0], screen[1]);
    expect(pdf[0]).toBeCloseTo(40);
    expect(pdf[1]).toBeCloseTo(50);
  });

  it("burns annotations onto the intended pages of a multi-page fixture", async () => {
    let data = addStroke(emptySidecar("fixture.pdf"), 1, stroke);
    data = addStroke(data, 2, { ...stroke, color: "#d20f39" });
    const exported = await PDFDocument.load(await burnSidecar(await fixture(), data));
    expect(exported.getPageCount()).toBe(2);
    for (const page of exported.getPages()) {
      const annotations = page.node.Annots();
      expect(annotations?.size()).toBe(1);
      const annotation = annotations!.lookup(0, PDFDict);
      expect(annotation.lookup(PDFName.of("Subtype"), PDFName).toString()).toBe("/Ink");
    }
  });

  it("rejects malformed PDF input", async () => {
    await expect(readPageMetrics(new ArrayBuffer(8))).rejects.toThrow();
  });
});
