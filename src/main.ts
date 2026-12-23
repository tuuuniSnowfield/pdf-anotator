import { FileView, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import type { StrokeStyle } from "./core/types";
import { PdfSession } from "./ui/session";

export default class InkOnPdfPlugin extends Plugin {
  private sessions = new Map<WorkspaceLeaf, PdfSession>();
  private style: StrokeStyle = { tool: "pen", color: "#d20f39", width: 2.5, opacity: 1 };
  private flush = () => {
    for (const session of this.sessions.values()) void session.save();
  };

  onload() {
    this.registerEvent(this.app.workspace.on("layout-change", () => this.refresh()));
    this.registerEvent(this.app.workspace.on("file-open", () => this.refresh()));
    this.addCommand({ id: "ink-undo", name: "Undo ink", callback: () => this.activeSession()?.undo() });
    this.addCommand({ id: "ink-redo", name: "Redo ink", callback: () => this.activeSession()?.redo() });
    this.addCommand({ id: "ink-pen", name: "Use ink pen", callback: () => this.setTool("pen") });
    this.addCommand({ id: "ink-eraser", name: "Toggle ink eraser", callback: () => {
      this.setTool(this.style.tool === "eraser" ? "pen" : "eraser");
    } });
    this.app.workspace.onLayoutReady(() => this.refresh());
    window.addEventListener("beforeunload", this.flush);
  }

  private setTool(tool: StrokeStyle["tool"]) {
    this.style = { ...this.style, tool };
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
        style: () => this.style
      }));
    }
  }

  onunload() {
    window.removeEventListener("beforeunload", this.flush);
    for (const session of this.sessions.values()) void session.close();
    this.sessions.clear();
  }
}
