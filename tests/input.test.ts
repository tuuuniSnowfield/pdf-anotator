import { describe, expect, it } from "vitest";
import { allowsPointer, nextInputMode } from "../src/core/input";
import { normalizeSettings } from "../src/core/settings";

describe("touch input policy", () => {
  it("gives pen priority in Auto mode", () => {
    expect(allowsPointer("auto", "touch", false)).toBe(true);
    expect(allowsPointer("auto", "touch", true)).toBe(false);
    expect(allowsPointer("auto", "pen", true)).toBe(true);
  });

  it("honors Pen only and Finger only modes", () => {
    expect(allowsPointer("pen", "touch", false)).toBe(false);
    expect(allowsPointer("pen", "pen", false)).toBe(true);
    expect(allowsPointer("finger", "touch", true)).toBe(true);
    expect(allowsPointer("finger", "pen", false)).toBe(false);
    expect(allowsPointer("auto", "mouse", false)).toBe(false);
  });

  it("cycles modes and normalizes persisted settings", () => {
    expect(nextInputMode("auto")).toBe("pen");
    expect(nextInputMode("pen")).toBe("finger");
    expect(nextInputMode("finger")).toBe("auto");
    expect(normalizeSettings({ inputMode: "invalid" as never, autosaveInterval: 10 }).inputMode).toBe("auto");
    expect(normalizeSettings({ autosaveInterval: 10 }).autosaveInterval).toBe(250);
    expect(normalizeSettings({ exportFolder: "" }).exportFolder).toBe("");
  });
});
