import { contentHash } from "../core/hash";
import { sidecarPath } from "../core/schema";
import type { InkSettings } from "../core/settings";

export interface ExportHost {
  getSettings(): InkSettings;
  saveHashes(hashes: Record<string, string>): Promise<void>;
}

export async function recordExport(host: ExportHost, pdfPath: string, raw: string) {
  const hashes = { ...host.getSettings().exportHashes };
  hashes[sidecarPath(pdfPath)] = contentHash(raw);
  await host.saveHashes(hashes);
}
