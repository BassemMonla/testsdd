// File validation service with MIME type and magic number checking
import { ValidationError } from '../utils/errors.js';

// Allowed MIME types
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

// Maximum file size (10MB)
const MAX_SIZE = 10 * 1024 * 1024;

// Magic number signatures for file type verification
const MAGIC_NUMBERS = {
  'image/jpeg': [[0xFF, 0xD8, 0xFF]],
  'image/png': [[0x89, 0x50, 0x4E, 0x47]],
  'image/gif': [[0x47, 0x49, 0x46, 0x38]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]]
};

/**
 * Validate a photo file
 * @param {File} file - File to validate
 * @throws {ValidationError} If validation fails
 */
export async function validatePhoto(file) {
  // Check if file exists
  if (!file) {
    throw new ValidationError('No file provided');
  }

  // Check file size
  if (file.size > MAX_SIZE) {
    throw new ValidationError(`File too large (max 10MB). File size: ${formatFileSize(file.size)}`);
  }

  if (file.size === 0) {
    throw new ValidationError('File is empty');
  }

  // Check MIME type
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ValidationError(`Invalid file type: ${file.type}. Allowed types: JPEG, PNG, GIF, WebP`);
  }

  // Verify magic numbers (file signature)
  const isValid = await verifyMagicNumbers(file);
  if (!isValid) {
    throw new ValidationError('File content does not match its extension. File may be corrupted or renamed.');
  }

  return true;
}

/**
 * Verify file magic numbers match MIME type
 * @param {File} file - File to verify
 * @returns {Promise<boolean>} True if valid
 */
async function verifyMagicNumbers(file) {
  try {
    // Read first 4 bytes
    const buffer = await file.slice(0, 4).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    
    const signatures = MAGIC_NUMBERS[file.type];
    if (!signatures) {
      return false;
    }

    // Check if any signature matches
    return signatures.some(sig => 
      sig.every((byte, i) => bytes[i] === byte)
    );
  } catch (error) {
    console.error('Magic number verification failed:', error);
    return false;
  }
}

/**
 * Validate album name
 * @param {string} name - Album name to validate
 * @throws {ValidationError} If validation fails
 */
export function validateAlbumName(name) {
  if (!name || typeof name !== 'string') {
    throw new ValidationError('Album name is required', 'name');
  }

  const trimmed = name.trim();
  
  if (trimmed.length === 0) {
    throw new ValidationError('Album name cannot be empty', 'name');
  }

  if (trimmed.length > 100) {
    throw new ValidationError('Album name must be 100 characters or less', 'name');
  }

  return trimmed;
}

/**
 * Validate file path
 * @param {string} path - File path to validate
 * @throws {ValidationError} If validation fails
 */
export function validateFilePath(path) {
  if (!path || typeof path !== 'string') {
    throw new ValidationError('File path is required', 'file_path');
  }

  if (path.trim().length === 0) {
    throw new ValidationError('File path cannot be empty', 'file_path');
  }

  return path;
}

/**
 * Validate display order
 * @param {number} order - Display order to validate
 * @throws {ValidationError} If validation fails
 */
export function validateDisplayOrder(order) {
  if (typeof order !== 'number' || !Number.isInteger(order)) {
    throw new ValidationError('Display order must be an integer', 'display_order');
  }

  if (order < 0) {
    throw new ValidationError('Display order must be non-negative', 'display_order');
  }

  return order;
}

/**
 * Validate version number (for optimistic concurrency)
 * @param {number} version - Version number to validate
 * @throws {ValidationError} If validation fails
 */
export function validateVersion(version) {
  if (typeof version !== 'number' || !Number.isInteger(version)) {
    throw new ValidationError('Version must be an integer', 'version');
  }

  if (version < 0) {
    throw new ValidationError('Version must be non-negative', 'version');
  }

  return version;
}

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Get file extension from filename
 * @param {string} filename - Filename
 * @returns {string} File extension (lowercase, without dot)
 */
export function getFileExtension(filename) {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

/**
 * Check if file extension matches MIME type
 * @param {string} filename - Filename
 * @param {string} mimeType - MIME type
 * @returns {boolean} True if extension matches
 */
export function extensionMatchesMimeType(filename, mimeType) {
  const ext = getFileExtension(filename);
  const expectedExtensions = {
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png'],
    'image/gif': ['gif'],
    'image/webp': ['webp']
  };

  const expected = expectedExtensions[mimeType];
  return expected ? expected.includes(ext) : false;
}

// Made with Bob
