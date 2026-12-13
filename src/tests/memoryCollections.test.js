import { describe, it, expect } from "vitest";
import { filterMemoriesByTag, buildMemoryReport } from "../utils/memoryCollections.js";

const memories = [
  { id: 1, category: "Travel", tag_id: "t1" },
  { id: 2, category: "Food", tag_id: "t2" },
  { id: 3, category: "Travel", tag_id: "" },
  { id: 4, category: "Travel" }
];

describe("memory collection helpers", () => {
  it("returns all memories for the all filter", () => {
    expect(filterMemoriesByTag(memories, "all")).toBe(memories);
  });

  it("filters by a selected tag", () => {
    expect(filterMemoriesByTag(memories, "t1").map(memory => memory.id)).toEqual([1]);
  });

  it("filters memories without a tag", () => {
    expect(filterMemoriesByTag(memories, "untagged").map(memory => memory.id)).toEqual([3, 4]);
  });

  it("returns an empty list for non-array input", () => {
    expect(filterMemoriesByTag(null, "all")).toEqual([]);
    expect(buildMemoryReport(undefined)).toEqual({ totalMemories: 0, uniqueCategories: 0, categoryCounts: [] });
  });

  it("counts memories and groups category totals", () => {
    expect(buildMemoryReport(memories)).toEqual({
      totalMemories: 4, uniqueCategories: 2,
      categoryCounts: [{ category: "Travel", count: 3 }, { category: "Food", count: 1 }]
    });
  });

  it("groups missing categories under Uncategorised", () => {
    expect(buildMemoryReport([{ id: 5 }]).categoryCounts)
      .toEqual([{ category: "Uncategorised", count: 1 }]);
  });
});
