import { describe, expect, it } from "vitest";
import { shouldSkipExport, withHash } from "../src/core/delta";
import { claimOutputPath } from "../src/core/export";

describe("batch export decisions", () => {
  it("skips only unchanged content with an existing destination", () => {
    const hashes = withHash({}, "notes.pdf.ink.json", "one");
    expect(shouldSkipExport("notes.pdf.ink.json", "one", hashes, true)).toBe(true);
    expect(shouldSkipExport("notes.pdf.ink.json", "one", hashes, false)).toBe(false);
    expect(shouldSkipExport("notes.pdf.ink.json", "two", hashes, true)).toBe(false);
  });

  it("rejects duplicate destinations before writing either copy", () => {
    const claimed = new Map<string, string>();
    claimOutputPath(claimed, "annotated/notes.pdf", "one/notes.pdf");
    expect(() => claimOutputPath(claimed, "annotated/notes.pdf", "two/notes.pdf"))
      .toThrow("Duplicate destination");
    expect(claimed.get("annotated/notes.pdf")).toBe("one/notes.pdf");
  });
});
