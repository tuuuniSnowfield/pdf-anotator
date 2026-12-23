import { FileView, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { PdfSession } from "./ui/session";

export default class InkOnPdfPlugin extends Plugin {
  private sessions = new Map<WorkspaceLeaf, PdfSession>();

  onload() {
    this.registerEvent(this.app.workspace.on("layout-change", () => this.refresh()));
    this.registerEvent(this.app.workspace.on("file-open", () => this.refresh()));
    this.app.workspace.onLayoutReady(() => this.refresh());
  }

  private fileFor(leaf: WorkspaceLeaf): TFile | null {
    return leaf.view instanceof FileView ? leaf.view.file : null;
  }

  private refresh() {
    const leaves = this.app.workspace.getLeavesOfType("pdf");
    for (const [leaf, session] of this.sessions) {
      if (leaves.includes(leaf) && session.file.path === this.fileFor(leaf)?.path) continue;
      session.destroy();
      this.sessions.delete(leaf);
    }
    for (const leaf of leaves) {
      if (this.sessions.has(leaf)) continue;
      const file = this.fileFor(leaf);
      if (file) this.sessions.set(leaf, new PdfSession(this.app, file, leaf.view.containerEl));
    }
  }

  onunload() {
    for (const session of this.sessions.values()) session.destroy();
    this.sessions.clear();
  }
}
