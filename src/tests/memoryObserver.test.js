import { describe, it, expect, vi } from "vitest";
import { subscribeToMemoryChanges, publishMemoryChange } from "../observers/memoryObserver.js";

describe("memory observer", () => {
  it("notifies a subscriber about a valid event", () => {
    const observer = vi.fn();
    const unsubscribe = subscribeToMemoryChanges(observer);
    const event = { type: "created", memory: { id: "m1" } };
    publishMemoryChange(event);
    expect(observer).toHaveBeenCalledOnce();
    expect(observer).toHaveBeenCalledWith(event);
    unsubscribe();
  });

  it("stops notifying after unsubscribe", () => {
    const observer = vi.fn();
    const unsubscribe = subscribeToMemoryChanges(observer);
    unsubscribe();
    publishMemoryChange({ type: "deleted", memoryId: "m1" });
    expect(observer).not.toHaveBeenCalled();
  });

  it("rejects a non-function observer", () => {
    expect(() => subscribeToMemoryChanges("not a function")).toThrow(TypeError);
  });

  it("rejects an invalid event", () => {
    expect(() => publishMemoryChange({ type: "unknown" })).toThrow(TypeError);
  });
});
