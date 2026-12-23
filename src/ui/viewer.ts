import type { OverlayContext, PageMetrics } from "../core/types";
import { InkOverlay } from "./overlay";

export class ViewerObserver {
  private observer: MutationObserver;
  private pages = new Map<HTMLElement, InkOverlay>();
  private viewers = new Set<HTMLElement>();
  private hidden = false;

  constructor(private root: HTMLElement, private metrics: PageMetrics[],
    private context: OverlayContext) {
    this.observer = new MutationObserver(() => this.scan());
    this.observer.observe(root, { childList: true, subtree: true });
    this.scan();
  }

  refresh() {
    this.scan();
  }

  private scan() {
    const viewers = Array.from(this.root.querySelectorAll<HTMLElement>(".pdf-viewer"));
    if (this.root.matches(".pdf-viewer")) viewers.unshift(this.root);
    for (const viewer of viewers) {
      if (this.viewers.has(viewer)) continue;
      this.viewers.add(viewer);
      this.observer.observe(viewer, { childList: true, subtree: true });
    }
    const pages = Array.from(this.root.querySelectorAll<HTMLElement>(".pdf-page"));
    pages.forEach((page, index) => {
      const source = page.querySelector<HTMLCanvasElement>("canvas:not(.ink-on-pdf-overlay)");
      if (!source) return;
      const previous = this.pages.get(page);
      if (previous?.source === source) {
        previous.sync();
        return;
      }
      previous?.destroy();
      const number = Number.parseInt(page.dataset.pageNumber ?? "", 10) || index + 1;
      const metrics = this.metrics[number - 1];
      if (!metrics) return;
      const overlay = new InkOverlay(source, page, number, metrics, this.context);
      overlay.setHidden(this.hidden);
      this.pages.set(page, overlay);
    });
  }

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    for (const overlay of this.pages.values()) overlay.setHidden(hidden);
  }

  destroy() {
    this.observer.disconnect();
    for (const overlay of this.pages.values()) overlay.destroy();
    this.pages.clear();
    this.viewers.clear();
  }
}
