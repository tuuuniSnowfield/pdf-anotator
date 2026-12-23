import { App, Notice, TFile } from "obsidian";
import { readPageMetrics } from "../core/metrics";
import { addStroke, emptySidecar } from "../core/schema";
import { loadSidecar, saveSidecar } from "../core/sidecar";
import type { InkSidecar, InkStroke, OverlayContext } from "../core/types";
import { ViewerObserver } from "./viewer";

export class PdfSession {
  private viewer: ViewerObserver | null = null;
  private data: InkSidecar;
  private destroyed = false;
  private dirty = false;
  private revision = 0;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private savePromise: Promise<boolean> | null = null;

  constructor(private app: App, readonly file: TFile, private root: HTMLElement,
    private autosaveInterval: () => number = () => 1000) {
    this.data = emptySidecar(file.path);
    void this.initialize();
  }

  private async initialize() {
    try {
      const [bytes, loaded] = await Promise.all([
        this.app.vault.readBinary(this.file),
        loadSidecar(this.app.vault.adapter, this.file.path)
      ]);
      const metrics = await readPageMetrics(bytes);
      if (this.destroyed) return;
      this.data = loaded.data;
      const context: OverlayContext = {
        getStrokes: (page) => this.data.pages.find((item) => item.page === page)?.strokes ?? [],
        addStroke: (page, stroke) => this.addStroke(page, stroke),
        currentStyle: () => ({ tool: "pen", color: "#d20f39", width: 2.5, opacity: 1 })
      };
      this.viewer = new ViewerObserver(this.root, metrics, context);
    } catch (error) {
      if (!this.destroyed) new Notice(`Ink on PDF: ${this.file.path}: ${this.errorMessage(error)}`);
    }
  }

  private addStroke(pageNumber: number, stroke: InkStroke) {
    this.data = addStroke(this.data, pageNumber, stroke);
    this.revision++;
    this.dirty = true;
    this.viewer?.refresh();
    this.scheduleSave();
  }

  private scheduleSave() {
    if (this.destroyed) return;
    if (this.saveTimer !== null) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.save();
    }, Math.max(100, this.autosaveInterval()));
  }

  save(): Promise<boolean> {
    if (this.savePromise) return this.savePromise;
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.dirty) return Promise.resolve(true);
    const revision = this.revision;
    const snapshot = this.data;
    this.savePromise = this.writeSnapshot(snapshot, revision).then((saved) => {
      if (saved && this.dirty && !this.destroyed) this.scheduleSave();
      return saved;
    }).finally(() => {
      this.savePromise = null;
    });
    return this.savePromise;
  }

  private async writeSnapshot(snapshot: InkSidecar, revision: number): Promise<boolean> {
    try {
      await saveSidecar(this.app.vault.adapter, this.file.path, snapshot);
      if (this.revision === revision) this.dirty = false;
      return true;
    } catch (error) {
      new Notice(`Ink on PDF could not save ${this.file.path}: ${this.errorMessage(error)}`);
      return false;
    }
  }

  snapshot(): InkSidecar {
    return this.data;
  }

  async close() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.saveTimer !== null) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.viewer?.destroy();
    this.viewer = null;
    await this.save();
  }

  private errorMessage(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
