import { App, Modal } from "obsidian";
import type { BatchItem } from "./batch";

export class BatchResultModal extends Modal {
  constructor(app: App, private items: BatchItem[]) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: "Ink batch export" });
    const count = (status: BatchItem["status"]) => this.items.filter((item) => item.status === status).length;
    this.contentEl.createEl("p", {
      text: `${count("exported")} exported · ${count("skipped")} skipped · ${count("failed")} failed`
    });
    if (this.items.length === 0) {
      this.contentEl.createEl("p", { text: "No PDF ink sidecars were found." });
      return;
    }
    const list = this.contentEl.createEl("ul");
    for (const item of this.items) {
      const message = item.message ? ` — ${item.message}` : "";
      list.createEl("li", { text: `${item.status.toUpperCase()} ${item.path}${message}` });
    }
  }

  onClose() {
    this.contentEl.empty();
  }
}
