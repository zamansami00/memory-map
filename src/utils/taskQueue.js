/**
 * Promise-based worker queue for database mutations.
 * Only one write task runs at a time. A failed task does not block later tasks.
 * This prevents overlapping save/delete operations from racing within this app tab.
 */
let writeQueue = Promise.resolve();

export function runMemoryWrite(task) {
  const result = writeQueue.then(() => task());
  writeQueue = result.catch(() => undefined);
  return result;
}
