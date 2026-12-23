import { App, Notice, TFile } from "obsidian";
import { readPageMetrics } from "../core/metrics";
import type { InkPage, InkStroke, OverlayContext } from "../core/types";
import { ViewerObserver } from "./viewer";

export class PdfSession {
  private viewer: ViewerObserver | null = null;
  private pages = new Map<number, InkPage>();
  private destroyed = false;

  constructor(private app: App, readonly file: TFile, private root: HTMLElement) {
    void this.initialize();
  }

  private async initialize() {
    try {
      const bytes = await this.app.vault.readBinary(this.file);
      const metrics = await readPageMetrics(bytes);
      if (this.destroyed) return;
      const context: OverlayContext = {
        getStrokes: (page) => this.pages.get(page)?.strokes ?? [],
        addStroke: (page, stroke) => this.addStroke(page, stroke),
        currentStyle: () => ({ tool: "pen", color: "#d20f39", width: 2.5, opacity: 1 })
      };
      this.viewer = new ViewerObserver(this.root, metrics, context);
    } catch (error) {
      if (!this.destroyed) new Notice(`Ink on PDF: ${this.errorMessage(error)}`);
    }
  }

  private addStroke(pageNumber: number, stroke: InkStroke) {
    let page = this.pages.get(pageNumber);
    if (!page) {
      page = { page: pageNumber, strokes: [] };
      this.pages.set(pageNumber, page);
    }
    page.strokes.push(stroke);
  }

  private errorMessage(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }

  destroy() {
    this.destroyed = true;
    this.viewer?.destroy();
    this.pages.clear();
  }
}
