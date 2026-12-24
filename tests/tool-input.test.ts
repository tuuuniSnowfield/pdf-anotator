import { describe, expect, it, vi } from "vitest";
import type { InkPoint, StrokeStyle, TextHighlight } from "../src/core/types";
import { ToolInput, ToolInputContext } from "../src/ui/tool-input";

type Handler = (event: PointerEvent) => void;

function harness(tool: StrokeStyle["tool"]) {
  const listeners = new Map<string, Handler>();
  const canvas = {
    style: { touchAction: "", pointerEvents: "" },
    addEventListener: (type: string, handler: Handler) => listeners.set(type, handler),
    removeEventListener: (type: string) => listeners.delete(type),
    setPointerCapture: vi.fn(), hasPointerCapture: () => false
  } as unknown as HTMLCanvasElement;
  const style: StrokeStyle = { tool, color: "#f2b600", width: 3, opacity: 0.35, fontSize: 14 };
  const highlight: TextHighlight = { color: style.color, opacity: style.opacity, quads: [1, 2, 3, 2, 1, 4, 3, 4] };
  const context: ToolInputContext = {
    toPoint: (event) => [event.clientX, event.clientY, event.pressure] as InkPoint,
    currentStyle: () => style,
    inputMode: () => "auto", penSeen: () => false, markPenSeen: () => undefined,
    makeTextBounds: () => [0, 0, 100, 50],
    highlight: () => highlight,
    addShape: vi.fn(), addTextHighlight: vi.fn(), requestText: vi.fn(),
    setPreview: vi.fn(), repaint: vi.fn()
  };
  const input = new ToolInput(canvas, context);
  const fire = (type: string, x = 10, y = 20) => {
    const event = { pointerId: 1, pointerType: "mouse", clientX: x, clientY: y,
      pressure: 0.5, buttons: 1, preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as PointerEvent;
    listeners.get(type)?.(event);
    return event;
  };
  return { input, fire, context, highlight };
}

describe("ToolInput", () => {
  it("creates one shape from a drag and isolates pointerdown", () => {
    const { input, fire, context } = harness("rectangle");
    const down = fire("pointerdown");
    fire("pointermove", 50, 80);
    fire("pointerup", 50, 80);
    expect(down.stopPropagation).toHaveBeenCalledOnce();
    expect(context.addShape).toHaveBeenCalledWith(expect.objectContaining({
      shape: "rectangle", bounds: [10, 20, 50, 80]
    }));
    input.destroy();
  });

  it("requests text with drag bounds", () => {
    const { input, fire, context } = harness("text");
    fire("pointerdown");
    fire("pointerup", 50, 80);
    expect(context.requestText).toHaveBeenCalledWith([0, 0, 100, 50], expect.objectContaining({ tool: "text" }));
    expect(context.addShape).not.toHaveBeenCalled();
    input.destroy();
  });

  it("commits a text highlight from PDF text geometry", () => {
    const { input, fire, context, highlight } = harness("text-highlighter");
    fire("pointerdown");
    fire("pointermove", 80, 20);
    fire("pointerup", 80, 20);
    expect(context.addTextHighlight).toHaveBeenCalledWith(highlight);
    input.destroy();
  });
});
