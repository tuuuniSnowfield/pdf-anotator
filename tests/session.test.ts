import type { App, TFile } from "obsidian";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TextStore } from "../src/core/sidecar";
import type { InkStroke, OverlayContext } from "../src/core/types";
import type { SessionOptions } from "../src/ui/session-options";

const mocks = vi.hoisted(() => ({
  viewers: [] as { context: OverlayContext }[],
  notices: [] as string[]
}));

vi.mock("obsidian", () => ({
  Notice: class {
    constructor(message: string) { mocks.notices.push(message); }
  },
  Modal: class {}
}));

vi.mock("../src/core/metrics", () => ({ readPageMetrics: async () => [] }));
vi.mock("../src/ui/viewer", () => ({
  ViewerObserver: class {
    context: OverlayContext;
    constructor(_root: unknown, _metrics: unknown, context: OverlayContext) {
      this.context = context;
      mocks.viewers.push(this);
    }
    setHidden() {}
    syncTouchAction() {}
    refresh() {}
    destroy() {}
  }
}));

import { PdfSession } from "../src/ui/session";

const stroke: InkStroke = {
  tool: "pen", color: "#d20f39", width: 2.5, opacity: 1,
  points: [[10, 20, 0.5], [30, 40, 0.8]]
};

beforeEach(() => {
  mocks.viewers.length = 0;
  mocks.notices.length = 0;
});

async function makeSession(options: SessionOptions = {}) {
  const files = new Map<string, string>();
  const state = { failRename: false };
  const adapter: TextStore = {
    exists: async (path) => files.has(path),
    read: async (path) => {
      const value = files.get(path);
      if (value === undefined) throw new Error("missing");
      return value;
    },
    write: async (path, data) => { files.set(path, data); },
    rename: async (oldPath, newPath) => {
      if (state.failRename) throw new Error("locked");
      if (files.has(newPath)) throw new Error("Destination file already exists");
      const value = files.get(oldPath);
      if (value === undefined) throw new Error("missing temporary file");
      files.delete(oldPath);
      files.set(newPath, value);
    },
    remove: async (path) => { files.delete(path); }
  };
  const app = {
    vault: { adapter, readBinary: async () => new ArrayBuffer(0) }
  } as unknown as App;
  const file = { path: "notes.pdf" } as TFile;
  const session = new PdfSession(app, file, {} as HTMLElement, options);
  await vi.waitFor(() => expect(mocks.viewers).toHaveLength(1));
  return { session, files, state, context: mocks.viewers[0].context };
}

describe("PdfSession close integration", () => {
  it("shares one close operation and awaits auto-burn once", async () => {
    let closed = 0;
    const { session, context } = await makeSession({ onClose: async () => { closed++; } });
    context.addStroke(1, stroke);
    const first = session.close();
    const second = session.close();
    expect(second).toBe(first);
    expect(await first).toBe(true);
    expect(await second).toBe(true);
    expect(closed).toBe(1);
  });

  it("retains dirty data and retries a failed atomic close", async () => {
    let closed = 0;
    const { session, context, files, state } = await makeSession({ onClose: () => { closed++; } });
    context.addStroke(1, stroke);
    state.failRename = true;
    expect(await session.close()).toBe(false);
    expect(session.closed).toBe(true);
    expect(files.has("notes.pdf.ink.json")).toBe(false);
    state.failRename = false;
    expect(await session.close()).toBe(true);
    expect(files.has("notes.pdf.ink.json")).toBe(true);
    expect(closed).toBe(1);
  });

  it("saves repeated revisions when the sidecar destination already exists", async () => {
    const { session, context, files } = await makeSession();
    context.addStroke(1, stroke);
    expect(await session.flush()).toBe(true);
    context.addStroke(1, { ...stroke, color: "#1769aa" });
    expect(await session.flush()).toBe(true);
    const saved = JSON.parse(files.get("notes.pdf.ink.json")!);
    expect(saved.pages[0].strokes).toHaveLength(2);
    expect([...files.keys()].some((path) => path.includes(".tmp-") || path.includes(".bak-"))).toBe(false);
  });

  it("ignores late text or tool commits after the leaf closes", async () => {
    const { session, context, files } = await makeSession();
    expect(await session.close()).toBe(true);
    context.addStroke(1, stroke);
    context.addText(1, { lines: ["late"], color: "#202124", opacity: 1, fontSize: 14, bounds: [0, 0, 50, 50] });
    expect(await session.flush()).toBe(true);
    expect(files.has("notes.pdf.ink.json")).toBe(false);
  });
});
