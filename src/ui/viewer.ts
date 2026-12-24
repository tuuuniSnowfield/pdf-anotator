import type { OverlayContext, PageMetrics } from "../core/types";
import { InkOverlay } from "./overlay";
import { PDF_PAGE_SELECTOR, PDF_VIEWER_SELECTOR, pdfPageNumber } from "./viewer-contract";

export class ViewerObserver {
  private observer: MutationObserver;
  private pages = new Map<HTMLElement, InkOverlay>();
  private viewers = new Set<HTMLElement>();
  private hidden = false;
  private failed = false;

  constructor(private root: HTMLElement, private metrics: PageMetrics[],
    private context: OverlayContext, private onError: (error: unknown) => void) {
    this.observer = new MutationObserver(() => this.runScan());
    this.observer.observe(root, { childList: true, subtree: true });
    this.runScan();
  }

  refresh() {
    this.failed = false;
    this.observer.observe(this.root, { childList: true, subtree: true });
    this.runScan();
  }

  private runScan() {
    if (this.failed) return;
    try {
      this.scan();
    } catch (error) {
      this.failed = true;
      this.observer.disconnect();
      this.onError(error);
    }
  }

  private scan() {
    const viewers = Array.from(this.root.querySelectorAll<HTMLElement>(PDF_VIEWER_SELECTOR));
    if (this.root.matches(PDF_VIEWER_SELECTOR)) viewers.unshift(this.root);
    for (const viewer of viewers) {
      if (this.viewers.has(viewer)) continue;
      this.viewers.add(viewer);
      this.observer.observe(viewer, { childList: true, subtree: true });
    }
    const pages = Array.from(this.root.querySelectorAll<HTMLElement>(PDF_PAGE_SELECTOR));
    const seen = new Set<HTMLElement>();
    pages.forEach((page, index) => {
      seen.add(page);
      const previous = this.pages.get(page);
      const source = page.querySelector<HTMLCanvasElement>("canvas:not(.ink-on-pdf-overlay)");
      if (!source) {
        previous?.destroy();
        this.pages.delete(page);
        return;
      }
      if (previous?.source === source) {
        previous.sync();
        return;
      }
      previous?.destroy();
      this.pages.delete(page);
      const number = pdfPageNumber(page.dataset.pageNumber, index + 1);
      const metrics = this.metrics[number - 1];
      if (!metrics) return;
      const overlay = new InkOverlay(source, page, number, metrics, this.context);
      overlay.setHidden(this.hidden);
      this.pages.set(page, overlay);
    });
    for (const [page, overlay] of this.pages) {
      if (!seen.has(page)) {
        overlay.destroy();
        this.pages.delete(page);
      }
    }
  }

  syncTouchAction() {
    for (const overlay of this.pages.values()) overlay.syncTouchAction();
  }

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    for (const overlay of this.pages.values()) overlay.setHidden(hidden);
  }

  destroy() {
    this.failed = true;
    this.observer.disconnect();
    for (const overlay of this.pages.values()) overlay.destroy();
    this.pages.clear();
    this.viewers.clear();
  }
}
