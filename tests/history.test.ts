import { describe, expect, it } from "vitest";
import { SidecarHistory } from "../src/core/history";
import { addStroke, emptySidecar, eraseStrokeAt } from "../src/core/schema";
import type { InkStroke } from "../src/core/types";

const stroke: InkStroke = {
  tool: "pen", color: "#d20f39", width: 2.5, opacity: 1,
  points: [[0, 0, 0.5], [100, 0, 0.5]]
};

describe("ink history and eraser", () => {
  it("undoes and redoes immutable sidecar snapshots", () => {
    const first = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    const second = addStroke(first, 1, { ...stroke, color: "#000000" });
    const history = new SidecarHistory(first);
    expect(history.commit(second)).toBe(true);
    expect(history.undo()).toBe(true);
    expect(history.value).toEqual(first);
    expect(history.redo()).toBe(true);
    expect(history.value).toEqual(second);
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);
  });

  it("clears redo after a new edit", () => {
    const first = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    const history = new SidecarHistory(first);
    history.commit(addStroke(first, 1, stroke));
    history.undo();
    history.commit(emptySidecar("notes.pdf"));
    expect(history.canRedo()).toBe(false);
  });

  it("erases a whole hit stroke and ignores a miss", () => {
    const data = addStroke(emptySidecar("notes.pdf"), 1, stroke);
    expect(eraseStrokeAt(data, 1, [50, 20, 0.5], 1)).toBe(data);
    const erased = eraseStrokeAt(data, 1, [50, 2, 0.5], 1);
    expect(erased.pages).toEqual([]);
    expect(data.pages[0].strokes).toHaveLength(1);
  });
});
