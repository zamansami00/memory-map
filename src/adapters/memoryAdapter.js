/**
 * Adapts a Supabase memory row to the shape used by the React application.
 * Keeps database column names and UI property names separate.
 *
 * @param {Object} row - A memory record returned by Supabase.
 * @returns {Object} A normalized memory object for the application.
 */
export function rowToMemory(row) {
  if (!row || typeof row !== "object") {
    throw new TypeError("A valid Supabase memory row is required.");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    date: row.date,
    category: row.category,
    tag_id: row.tag_id ?? "",
    photo: row.photo_url ?? "",
    photos: row.photos ?? [],
    location: {
      lat: row.lat,
      lng: row.lng
    }
  };
}
