import { App, Notice } from "obsidian";
import { hasChanged, withHash } from "../core/delta";
import { isSidecarPath, outputPath, pdfPathForSidecar } from "../core/export";
import { sidecarPath } from "../core/schema";
import { exportFile } from "./export";
import { ExportHost, recordExport } from "./export-state";

export type BatchStatus = "exported" | "skipped" | "failed";
export interface BatchItem {
  path: string;
  status: BatchStatus;
  message?: string;
}

export async function exportAll(app: App, host: ExportHost): Promise<BatchItem[]> {
  const settings = host.getSettings();
  let hashes = { ...settings.exportHashes };
  const items: BatchItem[] = [];
  const destinations = new Map<string, string>();
  const sidecars = app.vault.getFiles().filter((file) => isSidecarPath(file.path));
  for (const file of sidecars) {
    const sidecar = file.path;
    const pdfPath = pdfPathForSidecar(sidecar);
    try {
      const destination = outputPath(pdfPath, settings.exportFolder, settings.filenamePattern);
      const previous = destinations.get(destination);
      if (previous) throw new Error(`Duplicate destination also used by ${previous}`);
      destinations.set(destination, pdfPath);
      const raw = await app.vault.adapter.read(sidecar);
      if (!hasChanged(sidecar, raw, hashes) && await app.vault.adapter.exists(destination)) {
        items.push({ path: pdfPath, status: "skipped" });
        continue;
      }
      const result = await exportFile(app, pdfPath, destination, true);
      hashes = withHash(hashes, sidecar, result.raw);
      items.push({ path: result.path, status: "exported" });
    } catch (error) {
      items.push({ path: pdfPath, status: "failed", message: errorMessage(error) });
    }
  }
  try {
    await host.saveHashes(hashes);
  } catch (error) {
    items.push({ path: "Export hash data", status: "failed", message: errorMessage(error) });
  }
  return items;
}

export async function autoBurn(app: App, pdfPath: string, host: ExportHost) {
  try {
    const settings = host.getSettings();
    if (!settings.autoBurn || !(await app.vault.adapter.exists(sidecarPath(pdfPath)))) return;
    const destination = outputPath(pdfPath, settings.exportFolder, settings.filenamePattern);
    const result = await exportFile(app, pdfPath, destination, true);
    await recordExport(host, pdfPath, result.raw);
    new Notice(`Ink auto-burned to ${result.path}`);
  } catch (error) {
    new Notice(`Ink auto-burn failed for ${pdfPath}: ${errorMessage(error)}`);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
