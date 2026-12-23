import { App } from "obsidian";
import { burnSidecar } from "../core/burn";
import { outputPath } from "../core/export";
import { serializeSidecar } from "../core/schema";
import { loadSidecar } from "../core/sidecar";
import type { InkSettings } from "../core/settings";
import type { PdfSession } from "./session";

export interface ExportResult {
  path: string;
  raw: string;
}

export async function exportSession(app: App, session: PdfSession, settings: InkSettings): Promise<ExportResult> {
  if (!(await session.flush())) throw new Error("The sidecar could not be saved");
  const destination = outputPath(session.file.path, "", settings.filenamePattern);
  return exportFile(app, session.file.path, destination);
}

export async function exportFile(app: App, pdfPath: string, destination: string,
  requireSidecar = false): Promise<ExportResult> {
  if (destination === pdfPath) throw new Error("Export copy must not overwrite the original PDF");
  const loaded = await loadSidecar(app.vault.adapter, pdfPath, requireSidecar);
  const source = await app.vault.adapter.readBinary(pdfPath);
  const burned = await burnSidecar(source, loaded.data);
  await makeParentFolders(app, destination);
  await app.vault.adapter.writeBinary(destination, burned.slice().buffer as ArrayBuffer);
  return { path: destination, raw: loaded.raw ?? serializeSidecar(loaded.data) };
}

async function makeParentFolders(app: App, path: string) {
  const parts = path.split("/").slice(0, -1);
  let current = "";
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    if (!(await app.vault.adapter.exists(current))) await app.vault.adapter.mkdir(current);
  }
}
