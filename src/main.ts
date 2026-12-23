import { FileView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { nextInputMode } from "./core/input";
import { InkSettings, normalizeSettings } from "./core/settings";
import type { StrokeStyle } from "./core/types";
import { exportCurrent } from "./ui/export-command";
import { InkSettingsTab } from "./ui/settings";
import { PdfSession } from "./ui/session";
import { InkToolbar } from "./ui/toolbar";

export default class InkOnPdfPlugin extends Plugin {
  private sessions = new Map<WorkspaceLeaf, PdfSession>();
  private settings = normalizeSettings(null);
  private style: StrokeStyle = { tool: "pen", color: "#d20f39", width: 2.5, opacity: 1 };
  private toolbar: InkToolbar | null = null;
  private penSeen = false;
  private flush = () => {
    for (const session of this.sessions.values()) void session.save();
  };

  async onload() {
    this.settings = normalizeSettings(await this.loadData());
    this.registerEvent(this.app.workspace.on("layout-change", () => this.refresh()));
    this.registerEvent(this.app.workspace.on("file-open", () => this.refresh()));
    this.addCommand({ id: "ink-undo", name: "Undo ink", callback: () => this.activeSession()?.undo() });
    this.addCommand({ id: "ink-redo", name: "Redo ink", callback: () => this.activeSession()?.redo() });
    this.addCommand({ id: "ink-pen", name: "Use ink pen", callback: () => this.setTool("pen") });
    this.addCommand({ id: "ink-eraser", name: "Toggle ink eraser", callback: () => {
      this.setTool(this.style.tool === "eraser" ? "pen" : "eraser");
    } });
    this.addCommand({ id: "ink-export", name: "Export current PDF with ink", callback: () => {
      void exportCurrent(this.app, this.activeSession(), this.settings);
    } });
    this.addCommand({ id: "ink-input-mode", name: "Cycle ink input mode", callback: () => {
      const inputMode = nextInputMode(this.settings.inputMode);
      this.settings = { ...this.settings, inputMode };
      void this.saveSettings();
      new Notice(`Ink input mode: ${inputMode}`);
    } });
    this.toolbar = this.createToolbar();
    this.addSettingTab(new InkSettingsTab(this.app, this, this));
    this.app.workspace.onLayoutReady(() => this.refresh());
    window.addEventListener("beforeunload", this.flush);
  }

  private createToolbar() {
    return new InkToolbar({
      getStyle: () => this.style,
      setStyle: (style) => { this.style = style; },
      undo: () => this.activeSession()?.undo(),
      redo: () => this.activeSession()?.redo(),
      canUndo: () => this.activeSession()?.canUndo() ?? false,
      canRedo: () => this.activeSession()?.canRedo() ?? false,
      position: this.settings.toolbarPosition,
      collapsed: this.settings.toolbarCollapsed,
      onPosition: (toolbarPosition) => {
        this.settings = { ...this.settings, toolbarPosition };
        void this.saveSettings();
      },
      onCollapsed: (toolbarCollapsed) => {
        this.settings = { ...this.settings, toolbarCollapsed };
        void this.saveSettings();
      }
    });
  }

  private saveSettings() { return this.saveData(this.settings); }

  getSettings(): InkSettings { return this.settings; }

  updateSettings(patch: Partial<InkSettings>) {
    this.settings = normalizeSettings({ ...this.settings, ...patch });
    void this.saveSettings();
    this.applySettings();
  }

  private applySettings() {
    for (const session of this.sessions.values()) session.setHidden(this.settings.hideInk);
    this.toolbar?.refresh();
  }

  private setTool(tool: StrokeStyle["tool"]) {
    this.style = { ...this.style, tool, opacity: tool === "highlighter" ? 0.35 : 1 };
    this.toolbar?.refresh();
  }

  private activeSession() {
    const leaf = this.app.workspace.activeLeaf;
    return leaf ? this.sessions.get(leaf) : undefined;
  }

  private fileFor(leaf: WorkspaceLeaf): TFile | null {
    return leaf.view instanceof FileView ? leaf.view.file : null;
  }

  private refresh() {
    const leaves = this.app.workspace.getLeavesOfType("pdf");
    for (const [leaf, session] of this.sessions) {
      if (leaves.includes(leaf) && session.file.path === this.fileFor(leaf)?.path) continue;
      this.sessions.delete(leaf);
      void session.close();
    }
    for (const leaf of leaves) {
      if (this.sessions.has(leaf)) continue;
      const file = this.fileFor(leaf);
      if (file) this.sessions.set(leaf, new PdfSession(this.app, file, leaf.view.containerEl, {
        autosaveInterval: () => this.settings.autosaveInterval,
        style: () => this.style,
        inputMode: () => this.settings.inputMode,
        penSeen: () => this.penSeen,
        markPenSeen: () => { this.penSeen = true; },
        hideInk: () => this.settings.hideInk,
        onChange: () => this.toolbar?.refresh()
      }));
    }
    this.toolbar?.setVisible(leaves.length > 0);
    this.toolbar?.refresh();
  }

  onunload() {
    window.removeEventListener("beforeunload", this.flush);
    this.toolbar?.destroy();
    for (const session of this.sessions.values()) void session.close();
    this.sessions.clear();
  }
}
