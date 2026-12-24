import { describe, expect, it } from "vitest";
import { wrapText } from "../src/core/text";

describe("text box layout", () => {
  it("wraps words and preserves explicit newlines", () => {
    const measure = (line: string) => line.length * 10;
    expect(wrapText("one two three\nfour", 70, measure)).toEqual(["one two", "three", "four"]);
    expect(wrapText("one\n\ntwo", 100, measure)).toEqual(["one", "", "two"]);
  });

  it("splits words that are wider than the box", () => {
    const measure = (line: string) => line.length * 10;
    expect(wrapText("abcdefgh", 30, measure)).toEqual(["abc", "def", "gh"]);
  });
});
