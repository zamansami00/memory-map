import { describe, it, expect } from "vitest";
import { rowToMemory } from "../adapters/memoryAdapter.js";

describe("rowToMemory adapter", () => {
  it("maps a Supabase row to the application memory shape", () => {
    const result = rowToMemory({
      id: "m1", title: "Trip", description: "North", date: "2025-01-02",
      category: "Travel", tag_id: "t1", photo_url: "cover.jpg", photos: ["a.jpg"], lat: 33.7, lng: 73.0
    });
    expect(result).toEqual({
      id: "m1", title: "Trip", description: "North", date: "2025-01-02",
      category: "Travel", tag_id: "t1", photo: "cover.jpg", photos: ["a.jpg"],
      location: { lat: 33.7, lng: 73.0 }
    });
  });

  it("uses defaults for optional fields", () => {
    expect(rowToMemory({ id: "m2", title: "Memory", date: "2025-01-02", category: "Personal" }))
      .toMatchObject({ description: "", tag_id: "", photo: "", photos: [], location: { lat: undefined, lng: undefined } });
  });

  it.each([null, undefined, "invalid"])("rejects invalid row input", (row) => {
    expect(() => rowToMemory(row)).toThrow(TypeError);
  });
});
