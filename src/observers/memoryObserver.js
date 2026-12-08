/**
 * A small subject that publishes memory lifecycle events to its observers.
 * React components can subscribe without being coupled to the save/delete code.
 */
const memoryObservers = new Set();

/** Register an observer and return a function that removes the subscription. */
export function subscribeToMemoryChanges(observer) {
  if (typeof observer !== "function") {
    throw new TypeError("A memory observer must be a function.");
  }

  memoryObservers.add(observer);
  return () => memoryObservers.delete(observer);
}

/** Notify every registered observer about a created, updated, or deleted memory. */
export function publishMemoryChange(event) {
  if (!event || !["created", "updated", "deleted"].includes(event.type)) {
    throw new TypeError("A valid memory change event is required.");
  }

  memoryObservers.forEach(observer => observer(event));
}
