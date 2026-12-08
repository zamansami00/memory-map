/**
 * Raised when memory input does not satisfy the application's requirements.
 */
export class InvalidMemoryException extends Error {
  constructor(message = "The memory data is invalid.") {
    super(message);
    this.name = "InvalidMemoryException";
  }
}

/**
 * Raised when an operation refers to a memory that does not exist.
 */
export class MemoryNotFoundException extends Error {
  constructor(message = "The requested memory could not be found.") {
    super(message);
    this.name = "MemoryNotFoundException";
  }
}
