import { describe, it, expect } from "vitest";
import { InvalidMemoryException, MemoryNotFoundException } from "../errors/MemoryExceptions.js";

describe("custom memory exceptions", () => {
  it("creates InvalidMemoryException with its default message", () => {
    const error = new InvalidMemoryException();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("InvalidMemoryException");
    expect(error.message).toBe("The memory data is invalid.");
  });

  it("accepts a custom invalid-memory message", () => {
    expect(new InvalidMemoryException("Title is required").message).toBe("Title is required");
  });

  it("creates MemoryNotFoundException with its default message", () => {
    const error = new MemoryNotFoundException();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("MemoryNotFoundException");
    expect(error.message).toBe("The requested memory could not be found.");
  });

  it("accepts a custom not-found message", () => {
    expect(new MemoryNotFoundException("Missing record").message).toBe("Missing record");
  });
});
