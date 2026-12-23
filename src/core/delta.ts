import { contentHash } from "./hash";

export function hasChanged(sidecar: string, raw: string, hashes: Record<string, string>): boolean {
  return hashes[sidecar] !== contentHash(raw);
}

export function withHash(hashes: Record<string, string>, sidecar: string, raw: string): Record<string, string> {
  return { ...hashes, [sidecar]: contentHash(raw) };
}
