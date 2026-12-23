import { describe, expect, it } from "vitest";
import { addStroke, emptySidecar, parseSidecar, serializeSidecar, sidecarPath } from "../src/core/schema";
import { loadSidecar, saveSidecar, TextStore } from "../src/core/sidecar";
import type { InkStroke } from "../src/core/types";

class MemoryStore implements TextStore {
  files = new Map<string, string>();
  async exists(path: string) { return this.files.has(path); }
  async read(path: string) {
    const value = this.files.get(path);
    if (value === undefined) throw new Error("missing");
    return value;
  }
  async write(path: string, data: string) { this.files.set(path, data); }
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
      version: 1, pdf: "notes.pdf",
      pages: [{ page: 1, strokes: [{ ...stroke }] }]
    });
    expect(parseSidecar(raw)).toEqual(data);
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
