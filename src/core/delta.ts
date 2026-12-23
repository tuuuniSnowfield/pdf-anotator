import { contentHash } from "./hash";

export function hasChanged(sidecar: string, raw: string, hashes: Record<string, string>): boolean {
  return hashes[sidecar] !== contentHash(raw);
}

export function shouldSkipExport(sidecar: string, raw: string, hashes: Record<string, string>, destinationExists: boolean): boolean {
  return destinationExists && !hasChanged(sidecar, raw, hashes);
}

export function withHash(hashes: Record<string, string>, sidecar: string, raw: string): Record<string, string> {
  return { ...hashes, [sidecar]: contentHash(raw) };
}
