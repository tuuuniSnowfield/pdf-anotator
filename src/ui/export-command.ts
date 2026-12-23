import { App, Notice } from "obsidian";
import { exportSession } from "./export";
import { ExportHost, recordExport } from "./export-state";
import type { PdfSession } from "./session";

export async function exportCurrent(app: App, session: PdfSession | undefined, host: ExportHost) {
  if (!session) {
    new Notice("Open a PDF before exporting ink.");
    return;
  }
  try {
    const result = await exportSession(app, session, host.getSettings());
    await recordExport(host, session.file.path, result.raw);
    new Notice(`Ink exported to ${result.path}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    new Notice(`Ink export failed: ${message}`);
  }
}
