/**
 * Collection helpers used by map filtering and memory reports.
 * Arrays provide ordered List-like collections; Map and Set provide keyed
 * lookup and uniqueness without repeatedly scanning the same data.
 */
export function filterMemoriesByTag(memories, selectedTagFilter = "all") {
  const safeMemories = Array.isArray(memories) ? memories : [];
  if (selectedTagFilter === "all") return safeMemories;
  if (selectedTagFilter === "untagged") return safeMemories.filter(memory => !memory.tag_id);
  return safeMemories.filter(memory => memory.tag_id === selectedTagFilter);
}

export function buildMemoryReport(memories) {
  const safeMemories = Array.isArray(memories) ? memories : [];
  const categoryCounts = safeMemories.reduce((counts, memory) => {
    const category = memory.category || "Uncategorised";
    counts.set(category, (counts.get(category) || 0) + 1);
    return counts;
  }, new Map());
  const uniqueCategories = new Set(safeMemories.map(memory => memory.category || "Uncategorised"));
  return {
    totalMemories: safeMemories.length,
    uniqueCategories: uniqueCategories.size,
    categoryCounts: Array.from(categoryCounts, ([category, count]) => ({ category, count }))
  };
}
