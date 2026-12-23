import type { App, TFile } from "obsidian";
import { SidecarHistory } from "../core/history";
import { readPageMetrics } from "../core/metrics";
import { addStroke, emptySidecar, eraseStrokeAt } from "../core/schema";
import { loadSidecar, saveSidecar } from "../core/sidecar";
import type { InkSidecar, OverlayContext } from "../core/types";
import { notifyError } from "./errors";
import type { SessionOptions } from "./session-options";
import { ViewerObserver } from "./viewer";

export class PdfSession {
  private viewer: ViewerObserver | null = null;
  private history: SidecarHistory;
  private destroyed = false;
  private dirty = false;
  private revision = 0;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private savePromise: Promise<boolean> | null = null;
  private closePromise: Promise<boolean> | null = null;

  constructor(private app: App, readonly file: TFile, private root: HTMLElement,
    private options: SessionOptions = {}) {
    this.history = new SidecarHistory(emptySidecar(file.path));
    void this.initialize();
  }

  private async initialize() {
    try {
      const [bytes, loaded] = await Promise.all([
        this.app.vault.readBinary(this.file), loadSidecar(this.app.vault.adapter, this.file.path)
      ]);
      const metrics = await readPageMetrics(bytes);
      if (this.destroyed) return;
      this.history = new SidecarHistory(loaded.data);
      const context: OverlayContext = {
        getStrokes: (page) => this.history.value.pages.find((item) => item.page === page)?.strokes ?? [],
        addStroke: (page, stroke) => this.commit(addStroke(this.history.value, page, stroke)),
        eraseAt: (page, point, radius) => this.commit(eraseStrokeAt(this.history.value, page, point, radius)),
        currentStyle: () => this.options.style?.() ?? {
          tool: "pen", color: "#d20f39", width: 2.5, opacity: 1
        },
        inputMode: () => this.options.inputMode?.() ?? "auto",
        penSeen: () => this.options.penSeen?.() ?? false,
        markPenSeen: () => this.options.markPenSeen?.()
      };
      this.viewer = new ViewerObserver(this.root, metrics, context,
        (error) => notifyError(`Ink on PDF viewer ${this.file.path}`, error));
      this.viewer.setHidden(this.options.hideInk?.() ?? false);
    } catch (error) {
      if (!this.destroyed) notifyError(`Ink on PDF: ${this.file.path}`, error);
    }
  }

  private commit(next: InkSidecar) {
    if (this.history.commit(next)) this.changed();
  }

  undo() { if (this.history.undo()) this.changed(); }
  redo() { if (this.history.redo()) this.changed(); }
  canUndo() { return this.history.canUndo(); }
  canRedo() { return this.history.canRedo(); }
  get closed() { return this.destroyed; }

  private changed() {
    this.revision++;
    this.dirty = true;
    this.viewer?.refresh();
    this.scheduleSave();
    this.options.onChange?.();
  }

  private scheduleSave() {
    if (this.destroyed) return;
    if (this.saveTimer !== null) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.save();
    }, Math.max(100, this.options.autosaveInterval?.() ?? 1000));
  }

  save(): Promise<boolean> {
    if (this.savePromise) return this.savePromise;
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.dirty) return Promise.resolve(true);
    const revision = this.revision;
    const snapshot = this.history.value;
    this.savePromise = this.writeSnapshot(snapshot, revision).then((saved) => {
      if (saved && this.dirty && !this.destroyed) this.scheduleSave();
      return saved;
    }).finally(() => { this.savePromise = null; });
    return this.savePromise;
  }

  async flush(): Promise<boolean> {
    let saved = await this.save();
    while (saved && this.dirty) saved = await this.save();
    return saved;
  }

  private async writeSnapshot(snapshot: InkSidecar, revision: number): Promise<boolean> {
    try {
      await saveSidecar(this.app.vault.adapter, this.file.path, snapshot);
      if (this.revision === revision) this.dirty = false;
      return true;
    } catch (error) {
      notifyError(`Ink on PDF could not save ${this.file.path}`, error);
      return false;
    }
  }

  setHidden(hidden: boolean) { this.viewer?.setHidden(hidden); }
  syncTouchAction() { this.viewer?.syncTouchAction(); }

  close(): Promise<boolean> {
    if (!this.closePromise) {
      this.closePromise = this.finishClose().catch((error) => {
        notifyError(`Ink on PDF could not close ${this.file.path}`, error);
        return false;
      }).then((saved) => {
        if (!saved) this.closePromise = null;
        return saved;
      });
    }
    return this.closePromise;
  }

  private async finishClose(): Promise<boolean> {
    if (!this.destroyed) {
      this.destroyed = true;
      if (this.saveTimer !== null) clearTimeout(this.saveTimer);
      this.saveTimer = null;
      this.viewer?.destroy();
      this.viewer = null;
    }
    try {
      const saved = await this.flush();
      if (saved) await this.options.onClose?.();
      return saved;
    } catch (error) {
      notifyError(`Ink on PDF could not close ${this.file.path}`, error);
      return false;
    }
  }
}
