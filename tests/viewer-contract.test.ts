import { describe, expect, it } from "vitest";
import { PDF_PAGE_SELECTOR, PDF_VIEWER_SELECTOR, pdfPageNumber } from "../src/ui/viewer-contract";

describe("Obsidian PDF viewer contract", () => {
  it("supports current and legacy viewer containers", () => {
    expect(PDF_VIEWER_SELECTOR).toContain(".pdfViewer");
    expect(PDF_VIEWER_SELECTOR).toContain(".pdf-viewer");
    expect(PDF_VIEWER_SELECTOR).toContain(".pdf-viewer-container");
  });

  it("supports current data-numbered pages and legacy pages", () => {
    expect(PDF_PAGE_SELECTOR).toContain(".page[data-page-number]");
    expect(PDF_PAGE_SELECTOR).toContain(".pdf-page");
  });

  it("uses positive integer page numbers and a safe fallback", () => {
    expect(pdfPageNumber("3", 1)).toBe(3);
    expect(pdfPageNumber("0", 2)).toBe(2);
    expect(pdfPageNumber("invalid", 4)).toBe(4);
    expect(pdfPageNumber(undefined, 5)).toBe(5);
  });
});
