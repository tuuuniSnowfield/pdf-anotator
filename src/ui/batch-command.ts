import { App, Notice } from "obsidian";
import { exportAll } from "./batch";
import { BatchResultModal } from "./batch-modal";
import type { ExportHost } from "./export-state";

export async function runBatchCommand(app: App, host: ExportHost) {
  try {
    const items = await exportAll(app, host);
    new BatchResultModal(app, items).open();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    new Notice(`Ink batch export failed: ${message}`);
  }
}
