import { describe, it, expect } from "vitest";
import { runMemoryWrite } from "../utils/taskQueue.js";

describe("memory write queue", () => {
  it("runs queued writes in the order they were added", async () => {
    const order = [];
    const first = runMemoryWrite(async () => { await new Promise(resolve => setTimeout(resolve, 10)); order.push("first"); });
    const second = runMemoryWrite(async () => { order.push("second"); });
    const third = runMemoryWrite(async () => { order.push("third"); });
    await Promise.all([first, second, third]);
    expect(order).toEqual(["first", "second", "third"]);
  });

  it("continues processing after a task rejects", async () => {
    const order = [];
    const failed = runMemoryWrite(async () => { order.push("failed"); throw new Error("expected test failure"); });
    const next = runMemoryWrite(async () => { order.push("next"); return "done"; });
    await expect(failed).rejects.toThrow("expected test failure");
    await expect(next).resolves.toBe("done");
    expect(order).toEqual(["failed", "next"]);
  });
});
