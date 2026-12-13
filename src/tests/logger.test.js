import { describe, it, expect, vi, afterEach } from "vitest";
import { logInfo, logWarning, logSevere } from "../utils/logger.js";

describe("application logger", () => {
  afterEach(() => vi.restoreAllMocks());

  it("writes INFO messages to console.info", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    logInfo("Memory saved");
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toMatch(/\[INFO\]/);
    expect(spy.mock.calls[0][1]).toBe("Memory saved");
  });

  it("writes WARNING messages to console.warn", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    logWarning("Photo skipped");
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toMatch(/\[WARNING\]/);
    expect(spy.mock.calls[0][1]).toBe("Photo skipped");
  });

  it("writes SEVERE messages and errors to console.error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("Upload failed");
    logSevere("Photo upload failed", error);
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toMatch(/\[SEVERE\]/);
    expect(spy.mock.calls[0][1]).toBe("Photo upload failed");
    expect(spy.mock.calls[0][2]).toBe(error);
  });
});
