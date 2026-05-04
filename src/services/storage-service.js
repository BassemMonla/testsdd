// Storage service - File System Access API with fallback
import { validatePhoto } from './validation-service.js';

// Check if File System Access API is available
const hasFileSystemAccess = 'showOpenFilePicker' in window;

/**
 * Select photos from file system
 * @param {boolean} multiple - Allow multiple selection
 * @returns {Promise<Array<File>>} Selected files
 */
export async function selectPhotos(multiple = true) {
  if (hasFileSystemAccess) {
    return selectPhotosWithFSA(multiple);
  } else {
    return selectPhotosWithFileInput(multiple);
  }
}

/**
 * Select photos using File System Access API
 * @param {boolean} multiple - Allow multiple selection
 * @returns {Promise<Array<File>>} Selected files
 */
async function selectPhotosWithFSA(multiple) {
  try {
    const options = {
      types: [
        {
          description: 'Images',
          accept: {
            'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp']
          }
        }
      ],
      multiple
    };

    const fileHandles = await window.showOpenFilePicker(options);
    const files = await Promise.all(
      fileHandles.map(handle => handle.getFile())
    );

    // Validate all files
    for (const file of files) {
      await validatePhoto(file);
    }

    return files;
  } catch (error) {
    if (error.name === 'AbortError') {
      // User cancelled
      return [];
    }
    throw error;
  }
}

/**
 * Select photos using traditional file input (fallback)
 * @param {boolean} multiple - Allow multiple selection
 * @returns {Promise<Array<File>>} Selected files
 */
function selectPhotosWithFileInput(multiple) {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/gif,image/webp';
    input.multiple = multiple;

    input.onchange = async () => {
      try {
        const files = Array.from(input.files || []);
        
        // Validate all files
        for (const file of files) {
          await validatePhoto(file);
        }
        
        resolve(files);
      } catch (error) {
        reject(error);
      }
    };

    input.oncancel = () => {
      resolve([]);
    };

    input.click();
  });
}

/**
 * Request directory access (for future use)
 * @returns {Promise<FileSystemDirectoryHandle|null>} Directory handle or null
 */
export async function requestDirectoryAccess() {
  if (!hasFileSystemAccess) {
    console.warn('File System Access API not available');
    return null;
  }

  try {
    const dirHandle = await window.showDirectoryPicker();
    
    // Store handle in IndexedDB for persistence
    await storeDirectoryHandle(dirHandle);
    
    return dirHandle;
  } catch (error) {
    if (error.name === 'AbortError') {
      return null;
    }
    throw error;
  }
}

/**
 * Store directory handle in IndexedDB
 * @param {FileSystemDirectoryHandle} handle - Directory handle
 * @returns {Promise<void>}
 */
async function storeDirectoryHandle(handle) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('PhotoAlbumDB', 1);

    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(['fileHandles'], 'readwrite');
      const store = transaction.objectStore('fileHandles');
      
      store.put(handle, 'photoDirectory');
      
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    };

    request.onerror = () => reject(request.error);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('fileHandles')) {
        db.createObjectStore('fileHandles');
      }
    };
  });
}

/**
 * Retrieve stored directory handle
 * @returns {Promise<FileSystemDirectoryHandle|null>} Directory handle or null
 */
export async function getStoredDirectoryHandle() {
  if (!hasFileSystemAccess) {
    return null;
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open('PhotoAlbumDB', 1);

    request.onsuccess = () => {
      const db = request.result;
      
      if (!db.objectStoreNames.contains('fileHandles')) {
        resolve(null);
        return;
      }

      const transaction = db.transaction(['fileHandles'], 'readonly');
      const store = transaction.objectStore('fileHandles');
      const getRequest = store.get('photoDirectory');

      getRequest.onsuccess = () => {
        resolve(getRequest.result || null);
      };

      getRequest.onerror = () => reject(getRequest.error);
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Check if File System Access API is supported
 * @returns {boolean} True if supported
 */
export function isFileSystemAccessSupported() {
  return hasFileSystemAccess;
}

/**
 * Create object URL for file
 * @param {File} file - File object
 * @returns {string} Object URL
 */
export function createFileURL(file) {
  return URL.createObjectURL(file);
}

/**
 * Revoke object URL
 * @param {string} url - Object URL to revoke
 */
export function revokeFileURL(url) {
  URL.revokeObjectURL(url);
}

// Made with Bob
