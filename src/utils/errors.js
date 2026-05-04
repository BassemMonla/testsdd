// Custom error classes for Photo Album Organizer

/**
 * Validation error - invalid input data
 */
export class ValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

/**
 * Not found error - resource doesn't exist
 */
export class NotFoundError extends Error {
  constructor(resource, id) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
    this.resource = resource;
    this.id = id;
  }
}

/**
 * Duplicate error - resource already exists
 */
export class DuplicateError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DuplicateError';
  }
}

/**
 * Concurrency error - version mismatch (optimistic locking)
 */
export class ConcurrencyError extends Error {
  constructor(message, currentVersion) {
    super(message);
    this.name = 'ConcurrencyError';
    this.currentVersion = currentVersion;
  }
}

/**
 * Database error - database operation failed
 */
export class DatabaseError extends Error {
  constructor(message, originalError = null) {
    super(message);
    this.name = 'DatabaseError';
    this.originalError = originalError;
  }
}

/**
 * Check if error is a custom application error
 * @param {Error} error - Error to check
 * @returns {boolean} True if custom error
 */
export function isAppError(error) {
  return error instanceof ValidationError ||
         error instanceof NotFoundError ||
         error instanceof DuplicateError ||
         error instanceof ConcurrencyError ||
         error instanceof DatabaseError;
}

/**
 * Format error for user display
 * @param {Error} error - Error to format
 * @returns {string} User-friendly error message
 */
export function formatErrorMessage(error) {
  if (error instanceof ValidationError) {
    return error.field 
      ? `Invalid ${error.field}: ${error.message}`
      : `Validation error: ${error.message}`;
  }
  
  if (error instanceof NotFoundError) {
    return `${error.resource} not found`;
  }
  
  if (error instanceof DuplicateError) {
    return error.message;
  }
  
  if (error instanceof ConcurrencyError) {
    return 'This item was modified in another session. Please refresh and try again.';
  }
  
  if (error instanceof DatabaseError) {
    return 'A database error occurred. Please try again.';
  }
  
  return 'An unexpected error occurred. Please try again.';
}

// Made with Bob
