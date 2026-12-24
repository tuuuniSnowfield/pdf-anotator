import { App, Modal } from "obsidian";

export class TextPromptModal extends Modal {
  private settled = false;

  constructor(app: App, private result: (text: string | null) => void) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: "Add PDF text" });
    const input = this.contentEl.createEl("textarea", {
      attr: { rows: "6", placeholder: "Enter text…", "aria-label": "PDF text" }
    });
    input.style.width = "100%";
    input.style.minHeight = "120px";
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) this.finish(input.value);
    });
    const buttons = this.contentEl.createDiv({ cls: "ink-text-modal-buttons" });
    const add = buttons.createEl("button", { text: "Add text" });
    add.addEventListener("click", () => this.finish(input.value));
    const cancel = buttons.createEl("button", { text: "Cancel" });
    cancel.addEventListener("click", () => this.finish(null));
    input.focus();
  }

  private finish(text: string | null) {
    if (this.settled) return;
    if (text !== null && !text.trim()) return;
    this.settled = true;
    this.close();
    this.result(text);
  }

  onClose() {
    this.contentEl.empty();
    if (!this.settled) {
      this.settled = true;
      this.result(null);
    }
  }
}
