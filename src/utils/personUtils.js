// Shared helpers for displaying a person's initials.
export function initialsForName(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || "").join("");
}
