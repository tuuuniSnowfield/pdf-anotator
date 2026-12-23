import { emptySidecar, parseSidecar, serializeSidecar, sidecarPath } from "./schema";
import type { InkSidecar } from "./types";

export interface TextStore {
  exists(path: string): Promise<boolean>;
  read(path: string): Promise<string>;
  write(path: string, data: string): Promise<void>;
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
  const raw = serializeSidecar(data);
  await store.write(sidecarPath(pdfPath), raw);
  return raw;
}
