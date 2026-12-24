import { describe, expect, it, vi } from "vitest";
import type { InkStroke, InputMode, StrokeStyle, Tool } from "../src/core/types";
import { InkInput, InputContext } from "../src/ui/input";

type Handler = (event: PointerEvent) => void;

function harness(mode: InputMode, tool: Tool = "pen") {
  const listeners = new Map<string, Handler>();
  const canvas = {
    style: { touchAction: "", pointerEvents: "" },
    addEventListener: (type: string, handler: Handler) => listeners.set(type, handler),
    removeEventListener: (type: string) => listeners.delete(type),
    setPointerCapture: vi.fn(),
    hasPointerCapture: () => false
  } as unknown as HTMLCanvasElement;
  const strokes: InkStroke[] = [];
  const style: StrokeStyle = { tool, color: "#d20f39", width: 2.5, opacity: 1 };
  const context: InputContext = {
    toPoint: (event) => [event.clientX, event.clientY, event.pressure],
    currentStyle: () => style,
    addStroke: (stroke) => strokes.push(stroke),
    eraseAt: () => undefined,
    setActiveStroke: () => undefined,
    repaint: () => undefined,
    inputMode: () => mode,
    penSeen: () => false,
    markPenSeen: () => undefined
  };
  const input = new InkInput(canvas, context);
  const fire = (type: string, pointerType = "mouse") => {
    const event = {
      pointerId: 1, pointerType, clientX: 10, clientY: 20, pressure: 0.5, buttons: 1,
      preventDefault: vi.fn(), stopPropagation: vi.fn()
    } as unknown as PointerEvent;
    listeners.get(type)?.(event);
    return event;
  };
  return { input, fire, strokes };
}

describe("InkInput viewer event isolation", () => {
  it("draws with mouse without leaking pointerdown to the PDF viewer", () => {
    const { input, fire, strokes } = harness("auto");
    const down = fire("pointerdown");
    fire("pointermove");
    fire("pointerup");
    expect(down.preventDefault).toHaveBeenCalledOnce();
    expect(down.stopPropagation).toHaveBeenCalledOnce();
    expect(strokes).toHaveLength(1);
    expect(strokes[0].points).toHaveLength(3);
    input.destroy();
  });

  it("leaves disallowed mouse input to the viewer", () => {
    const { input, fire, strokes } = harness("pen");
    const down = fire("pointerdown");
    expect(down.preventDefault).not.toHaveBeenCalled();
    expect(down.stopPropagation).not.toHaveBeenCalled();
    expect(strokes).toHaveLength(0);
    input.destroy();
  });

  it("ignores the newer annotation tools", () => {
    const { input, fire, strokes } = harness("auto", "rectangle");
    const down = fire("pointerdown");
    expect(down.stopPropagation).not.toHaveBeenCalled();
    expect(strokes).toHaveLength(0);
    input.destroy();
  });
});
