import { FileView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { nextInputMode } from "./core/input";
import { styleForTool } from "./core/style";
import { InkSettings, normalizeSettings } from "./core/settings";
import { TaskQueue } from "./core/task-queue";
import type { StrokeStyle } from "./core/types";
import { autoBurn } from "./ui/batch";
import { runBatchCommand } from "./ui/batch-command";
import { notifyError } from "./ui/errors";
import { exportCurrent } from "./ui/export-command";
import { InkSettingsTab } from "./ui/settings";
import { PdfSession } from "./ui/session";
import type { InkToolbar } from "./ui/toolbar";
import { createInkToolbar } from "./ui/toolbar-factory";

export default class InkOnPdfPlugin extends Plugin {
  private sessions = new Map<WorkspaceLeaf, PdfSession>();
  private toolbars = new Map<WorkspaceLeaf, InkToolbar>();
  private inkSettings = normalizeSettings(null);
  private style: StrokeStyle = { tool: "pen", color: "#d20f39", width: 2.5, opacity: 1 };
  private penSeen = false;
  private refreshQueue = new TaskQueue();
  private unloading = false;
  private flush = () => {
    for (const session of this.sessions.values()) void session.flush();
  };
  async onload() {
    this.inkSettings = normalizeSettings(await this.loadData());
    this.registerEvent(this.app.workspace.on("layout-change", () => { void this.requestRefresh(); }));
    this.registerEvent(this.app.workspace.on("file-open", () => { void this.requestRefresh(); }));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => { void this.requestRefresh(); }));
    this.addCommand({ id: "ink-undo", name: "Undo ink", callback: () => this.activeSession()?.undo() });
    this.addCommand({ id: "ink-redo", name: "Redo ink", callback: () => this.activeSession()?.redo() });
    this.addCommand({ id: "ink-pen", name: "Use ink pen", callback: () => this.setTool("pen") });
    this.addCommand({ id: "ink-eraser", name: "Toggle ink eraser", callback: () => {
      this.setTool(this.style.tool === "eraser" ? "pen" : "eraser");
    } });
    this.addCommand({ id: "ink-export", name: "Export current PDF with ink", callback: () => {
      void exportCurrent(this.app, this.activeSession(), this);
    } });
    this.addCommand({ id: "ink-export-all", name: "Export all annotated PDFs", callback: () => {
      void runBatchCommand(this.app, this);
    } });
    this.addCommand({ id: "ink-input-mode", name: "Cycle ink input mode", callback: () => {
      const inputMode = nextInputMode(this.inkSettings.inputMode);
      this.inkSettings = { ...this.inkSettings, inputMode };
      this.syncTouchActions();
      void this.saveSettings();
      new Notice(`Ink input mode: ${inputMode}`);
    } });
    this.addSettingTab(new InkSettingsTab(this.app, this, this));
    this.app.workspace.onLayoutReady(() => { void this.requestRefresh(); });
    window.addEventListener("beforeunload", this.flush);
  }
  private requestRefresh(): Promise<void> {
    return this.refreshQueue.add(() => this.refresh()).catch((error) => {
      notifyError("Ink on PDF could not refresh PDF sessions", error);
    });
  }
  private saveSettings() { return this.saveData(this.inkSettings); }
  getSettings(): InkSettings { return this.inkSettings; }
  async saveHashes(exportHashes: Record<string, string>) {
    this.inkSettings = { ...this.inkSettings, exportHashes };
    await this.saveSettings();
  }
  updateSettings(patch: Partial<InkSettings>) {
    this.inkSettings = normalizeSettings({ ...this.inkSettings, ...patch });
    void this.saveSettings();
    this.applySettings();
  }
  private applySettings() {
    for (const session of this.sessions.values()) session.setHidden(this.inkSettings.hideInk);
    this.syncTouchActions();
    this.refreshToolbars();
  }
  private refreshToolbars() {
    for (const toolbar of this.toolbars.values()) toolbar.refresh();
  }
  private syncTouchActions() {
    for (const session of this.sessions.values()) session.syncTouchAction();
  }
  private setTool(tool: StrokeStyle["tool"]) {
    this.style = styleForTool(this.style, tool);
    this.refreshToolbars();
  }
  private activeSession() {
    const leaf = this.app.workspace.activeLeaf;
    const session = leaf ? this.sessions.get(leaf) : undefined;
    return session && !session.closed ? session : undefined;
  }
  private fileFor(leaf: WorkspaceLeaf): TFile | null {
    return leaf.view instanceof FileView ? leaf.view.file : null;
  }
  private async refresh() {
    if (this.unloading) return;
    let leaves = this.app.workspace.getLeavesOfType("pdf");
    for (const [leaf, session] of [...this.sessions]) {
      if (!session.closed && leaves.includes(leaf) && session.file.path === this.fileFor(leaf)?.path) continue;
      const saved = await session.close();
      this.toolbars.get(leaf)?.destroy();
      this.toolbars.delete(leaf);
      if (saved || this.unloading) this.sessions.delete(leaf);
    }
    if (this.unloading) return;
    leaves = this.app.workspace.getLeavesOfType("pdf");
    for (const leaf of leaves) {
      if (this.sessions.has(leaf)) continue;
      const view = leaf.view;
      if (!(view instanceof FileView) || !view.file) continue;
      const file = view.file;
      let toolbar: InkToolbar | null = null;
      const session = new PdfSession(this.app, file, view.contentEl, {
        autosaveInterval: () => this.inkSettings.autosaveInterval,
        style: () => this.style,
        inputMode: () => this.inkSettings.inputMode,
        penSeen: () => this.penSeen,
        markPenSeen: () => { this.penSeen = true; this.syncTouchActions(); },
        hideInk: () => this.inkSettings.hideInk,
        onChange: () => toolbar?.refresh(),
        onClose: () => autoBurn(this.app, file.path, this)
      });
      toolbar = createInkToolbar({
        host: view.contentEl,
        getStyle: () => this.style,
        setStyle: (style) => { this.style = style; this.refreshToolbars(); },
        getSession: () => session
      });
      this.sessions.set(leaf, session);
      this.toolbars.set(leaf, toolbar);
    }
    this.syncTouchActions();
    this.refreshToolbars();
  }

  async onunload() {
    this.unloading = true;
    window.removeEventListener("beforeunload", this.flush);
    for (const toolbar of this.toolbars.values()) toolbar.destroy();
    this.toolbars.clear();
    for (const [leaf, session] of [...this.sessions]) {
      if (await session.close()) this.sessions.delete(leaf);
    }
  }
}
