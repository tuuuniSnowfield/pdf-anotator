import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hasChanged, withHash } from "../src/core/delta";
import { contentHash } from "../src/core/hash";

describe("export delta hashes", () => {
  it("implements SHA-256 test vectors", () => {
    expect(contentHash("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(contentHash("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const value = " ink ✓".repeat(1000);
    expect(contentHash(value)).toBe(createHash("sha256").update(value).digest("hex"));
  });

  it("detects changed content and keeps hash updates immutable", () => {
    const initial = {};
    const saved = withHash(initial, "notes.pdf.ink.json", "one");
    expect(hasChanged("notes.pdf.ink.json", "one", saved)).toBe(false);
    expect(hasChanged("notes.pdf.ink.json", "two", saved)).toBe(true);
    expect(initial).toEqual({});
    expect(saved).not.toBe(initial);
  });
});
