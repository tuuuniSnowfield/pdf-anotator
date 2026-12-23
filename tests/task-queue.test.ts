import { describe, expect, it } from "vitest";
import { TaskQueue } from "../src/core/task-queue";

describe("TaskQueue", () => {
  it("serializes work and continues after a rejected task", async () => {
    const queue = new TaskQueue();
    const order: string[] = [];
    let release = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const first = queue.add(async () => {
      order.push("first-start");
      await gate;
      order.push("first-end");
    });
    const second = queue.add(async () => { order.push("second"); });
    await Promise.resolve();
    expect(order).toEqual(["first-start"]);
    release();
    await first;
    await second;
    expect(order).toEqual(["first-start", "first-end", "second"]);
    await expect(queue.add(() => Promise.reject(new Error("failed")))).rejects.toThrow("failed");
    await queue.add(async () => { order.push("after-failure"); });
    expect(order.at(-1)).toBe("after-failure");
  });
});
