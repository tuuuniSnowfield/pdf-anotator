import { App, Notice } from "obsidian";
import type { InkSettings } from "../core/settings";
import { exportSession } from "./export";
import type { PdfSession } from "./session";

export async function exportCurrent(app: App, session: PdfSession | undefined, settings: InkSettings) {
  if (!session) {
    new Notice("Open a PDF before exporting ink.");
    return;
  }
  try {
    const result = await exportSession(app, session, settings);
    new Notice(`Ink exported to ${result.path}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    new Notice(`Ink export failed: ${message}`);
  }
}
