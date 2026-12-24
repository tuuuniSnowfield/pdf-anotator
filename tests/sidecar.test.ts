import { describe, expect, it } from "vitest";
import { addStroke, emptySidecar, parseSidecar, serializeSidecar, sidecarPath } from "../src/core/schema";
import { loadSidecar, saveSidecar, TextStore } from "../src/core/sidecar";
import type { InkStroke } from "../src/core/types";

class MemoryStore implements TextStore {
  files = new Map<string, string>();
  renames: [string, string][] = [];
  failRename = false;
  failReplacement = false;
  async exists(path: string) { return this.files.has(path); }
  async read(path: string) {
    const value = this.files.get(path);
    if (value === undefined) throw new Error("missing");
    return value;
  }
  async write(path: string, data: string) { this.files.set(path, data); }
  async rename(oldPath: string, newPath: string) {
    this.renames.push([oldPath, newPath]);
    if (this.failRename) throw new Error("rename failed");
    if (this.failReplacement && oldPath.includes(".tmp-")) throw new Error("replace failed");
    if (this.files.has(newPath)) throw new Error("Destination file already exists");
    const value = this.files.get(oldPath);
    if (value === undefined) throw new Error("missing temporary file");
    this.files.delete(oldPath);
    this.files.set(newPath, value);
  }
  async remove(path: string) { this.files.delete(path); }
}

const stroke: InkStroke = {
  tool: "pen", color: "#d20f39", width: 2.5, opacity: 1,
  points: [[10, 20, 0.5], [30, 40, 0.8]]
};

describe("ink sidecars", () => {
  it("uses the documented path and exact schema", () => {
    const data = addStroke(emptySidecar("folder/notes.pdf"), 1, stroke);
    const raw = serializeSidecar(data);
    expect(sidecarPath("folder/notes.pdf")).toBe("folder/notes.pdf.ink.json");
    expect(JSON.parse(raw)).toEqual({
      version: 2, pdf: "notes.pdf",
      pages: [{ page: 1, strokes: [{ ...stroke }], shapes: [], texts: [], highlights: [] }]
    });
    expect(parseSidecar(raw)).toEqual(data);
  });

  it("migrates version-1 sidecars without losing strokes", () => {
    const legacy = JSON.stringify({ version: 1, pdf: "notes.pdf",
      pages: [{ page: 1, strokes: [stroke] }] });
    expect(parseSidecar(legacy)).toEqual({
      version: 2, pdf: "notes.pdf",
      pages: [{ page: 1, strokes: [stroke], shapes: [], texts: [], highlights: [] }]
    });
  });

  it("loads a missing sidecar as empty and saves a reloadable copy", async () => {
    const store = new MemoryStore();
    const missing = await loadSidecar(store, "notes.pdf");
    expect(missing.data.pages).toEqual([]);
    await expect(loadSidecar(store, "notes.pdf", true)).rejects.toThrow("Missing sidecar");
    const data = addStroke(missing.data, 2, stroke);
    await saveSidecar(store, "notes.pdf", data);
    expect((await loadSidecar(store, "notes.pdf")).data).toEqual(data);
  });

  it("uses a sibling temporary file for atomic replacement", async () => {
    const store = new MemoryStore();
    const data = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    await saveSidecar(store, "notes.pdf", data);
    expect(store.renames).toHaveLength(1);
    expect(store.renames[0][0]).toMatch(/^notes\.pdf\.ink\.json\.tmp-/);
    expect(store.renames[0][1]).toBe("notes.pdf.ink.json");
    expect(store.files.has(store.renames[0][0])).toBe(false);
  });

  it("replaces an existing sidecar without destination-exists errors", async () => {
    const store = new MemoryStore();
    const original = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    await saveSidecar(store, "notes.pdf", original);
    const updated = addStroke(original, 1, { ...stroke, color: "#1769aa" });
    await saveSidecar(store, "notes.pdf", updated);
    expect((await loadSidecar(store, "notes.pdf")).data).toEqual(updated);
    expect([...store.files.keys()].some((path) => path.includes(".tmp-") || path.includes(".bak-"))).toBe(false);
  });

  it("restores the previous sidecar when installing the temp file fails", async () => {
    const store = new MemoryStore();
    const original = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    await saveSidecar(store, "notes.pdf", original);
    store.failReplacement = true;
    const updated = addStroke(original, 1, { ...stroke, color: "#1769aa" });
    await expect(saveSidecar(store, "notes.pdf", updated)).rejects.toThrow("replace failed");
    expect((await loadSidecar(store, "notes.pdf")).data).toEqual(original);
    expect([...store.files.keys()].some((path) => path.includes(".tmp-") || path.includes(".bak-"))).toBe(false);
  });

  it("preserves the original and cleans up when replacement fails", async () => {
    const store = new MemoryStore();
    const original = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    await saveSidecar(store, "notes.pdf", original);
    const before = store.files.get("notes.pdf.ink.json");
    store.failRename = true;
    const updated = addStroke(original, 1, { ...stroke, color: "#1769aa" });
    await expect(saveSidecar(store, "notes.pdf", updated)).rejects.toThrow("rename failed");
    expect(store.files.get("notes.pdf.ink.json")).toBe(before);
    expect([...store.files.keys()].some((path) => path.includes(".tmp-"))).toBe(false);
  });

  it("rejects corrupt data without replacing it", async () => {
    const store = new MemoryStore();
    store.files.set("notes.pdf.ink.json", "{not json");
    await expect(loadSidecar(store, "notes.pdf")).rejects.toThrow("Corrupt sidecar");
    expect(store.files.get("notes.pdf.ink.json")).toBe("{not json");
  });

  it("rejects invalid points and eraser strokes", () => {
    expect(() => parseSidecar(JSON.stringify({ version: 1, pdf: "x.pdf", pages: [
      { page: 1, strokes: [{ ...stroke, points: [[1, 2]] }] }
    ] }))).toThrow("Invalid ink sidecar schema");
    expect(() => parseSidecar(JSON.stringify({ version: 1, pdf: "x.pdf", pages: [
      { page: 1, strokes: [{ ...stroke, tool: "eraser" }] }
    ] }))).toThrow("Invalid ink sidecar schema");
  });
});
