import { emptySidecar, parseSidecar, serializeSidecar, sidecarPath } from "./schema";
import type { InkSidecar } from "./types";

export interface TextStore {
  exists(path: string): Promise<boolean>;
  read(path: string): Promise<string>;
  write(path: string, data: string): Promise<void>;
  rename?(oldPath: string, newPath: string): Promise<void>;
  remove?(path: string): Promise<void>;
}

export interface LoadedSidecar {
  data: InkSidecar;
  raw: string | null;
}

export async function loadSidecar(store: TextStore, pdfPath: string, required = false): Promise<LoadedSidecar> {
  const path = sidecarPath(pdfPath);
  if (!(await store.exists(path))) {
    if (required) throw new Error(`Missing sidecar ${path}`);
    return { data: emptySidecar(pdfPath), raw: null };
  }
  const raw = await store.read(path);
  try {
    return { data: parseSidecar(raw), raw };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Corrupt sidecar ${path}: ${message}`);
  }
}

export async function saveSidecar(store: TextStore, pdfPath: string, data: InkSidecar): Promise<string> {
  const path = sidecarPath(pdfPath);
  const raw = serializeSidecar(data);
  if (!store.rename) throw new Error("Atomic sidecar writes require vault rename support");
  if (!store.remove) throw new Error("Sidecar replacement requires vault remove support");
  const temporary = `${path}.tmp-${temporarySuffix()}`;
  let backup: string | null = null;
  try {
    await store.write(temporary, raw);
    if (await store.exists(path)) {
      backup = `${path}.bak-${temporarySuffix()}`;
      await store.rename(path, backup);
    }
    try {
      await store.rename(temporary, path);
    } catch (error) {
      if (backup) await restoreBackup(store, backup, path);
      throw error;
    }
    if (backup) await store.remove(backup).catch(() => undefined);
    return raw;
  } catch (error) {
    await store.remove(temporary).catch(() => undefined);
    throw error;
  }
}

async function restoreBackup(store: TextStore, backup: string, path: string): Promise<void> {
  try {
    if (!store.rename) throw new Error("Vault rename support is unavailable during rollback");
    await store.rename(backup, path);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Save failed and rollback failed; previous sidecar is preserved at ${backup}: ${message}`);
  }
}

function temporarySuffix(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
