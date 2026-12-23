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
  const temporary = `${path}.tmp-${temporarySuffix()}`;
  try {
    await store.write(temporary, raw);
    await store.rename(temporary, path);
  } catch (error) {
    if (store.remove) await store.remove(temporary).catch(() => undefined);
    throw error;
  }
  return raw;
}

function temporarySuffix(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
