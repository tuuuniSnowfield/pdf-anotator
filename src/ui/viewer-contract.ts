export const PDF_VIEWER_SELECTOR = ".pdfViewer, .pdf-viewer, .pdf-viewer-container";
export const PDF_PAGE_SELECTOR = ".page[data-page-number], .pdf-page";

export function pdfPageNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
