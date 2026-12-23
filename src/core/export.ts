export function isSidecarPath(path: string): boolean {
  return path.endsWith(".ink.json");
}

export function pdfPathForSidecar(path: string): string {
  if (!isSidecarPath(path)) throw new Error(`Not an ink sidecar: ${path}`);
  return path.slice(0, -".ink.json".length);
}

export function outputPath(pdfPath: string, folder: string, pattern: string): string {
  const parts = pdfPath.split("/");
  const filename = parts.pop() ?? pdfPath;
  const name = filename.replace(/\.pdf$/i, "");
  const rendered = pattern.replaceAll("{name}", name).replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\.pdf$/i, "").trim();
  if (!rendered || rendered === "." || rendered === "..") throw new Error("Invalid export filename pattern");
  const safeFolder = normalizeFolder(folder);
  const parent = safeFolder || parts.join("/");
  const output = `${parent ? `${parent}/` : ""}${rendered}.pdf`;
  if (output === pdfPath) throw new Error("Export copy must not overwrite the original PDF");
  return output;
}

export function claimOutputPath(claimed: Map<string, string>, destination: string, pdfPath: string): void {
  const previous = claimed.get(destination);
  if (previous) throw new Error(`Duplicate destination also used by ${previous}`);
  claimed.set(destination, pdfPath);
}

export function normalizeFolder(folder: string): string {
  const parts = folder.replace(/\\/g, "/").split("/").filter(Boolean);
  if (parts.some((part) => part === "." || part === "..")) {
    throw new Error("Export folder must stay inside the vault");
  }
  return parts.join("/");
}
