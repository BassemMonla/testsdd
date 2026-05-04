// Photo modal UI component - Full-size photo viewer
import { createFileURL, revokeFileURL } from '../services/storage-service.js';
import { getPhotoFile } from './photo-grid.js';

let currentPhotoURL = null;

/**
 * Show photo in full-size modal
 * @param {Object} photo - Photo data
 * @param {File} file - Photo file object (optional)
 */
export function showPhotoModal(photo, file = null) {
  const modal = document.getElementById('photo-modal');
  const img = document.getElementById('photo-display');
  const closeBtn = document.getElementById('close-photo-btn');

  if (!modal || !img) {
    console.error('Photo modal elements not found');
    return;
  }

  // Get file from storage if not provided
  const photoFile = file || getPhotoFile(photo.id);
  
  if (photoFile) {
    // Create object URL for file
    if (currentPhotoURL) {
      revokeFileURL(currentPhotoURL);
    }
    currentPhotoURL = createFileURL(photoFile);
    img.src = currentPhotoURL;
  } else if (photo.thumbnail_data) {
    // Fallback to thumbnail if file not available
    img.src = photo.thumbnail_data;
  } else {
    console.error('No image source available for photo');
    return;
  }

  img.alt = photo.file_name;
  modal.classList.remove('hidden');

  // Handle close
  const handleClose = () => {
    closePhotoModal();
  };

  // Handle escape key
  const handleKeyPress = (e) => {
    if (e.key === 'Escape') {
      closePhotoModal();
    }
  };

  // Handle click outside image
  const handleBackdropClick = (e) => {
    if (e.target === modal) {
      closePhotoModal();
    }
  };

  // Attach listeners
  closeBtn.addEventListener('click', handleClose);
  document.addEventListener('keydown', handleKeyPress);
  modal.addEventListener('click', handleBackdropClick);

  // Store cleanup function
  modal._cleanup = () => {
    closeBtn.removeEventListener('click', handleClose);
    document.removeEventListener('keydown', handleKeyPress);
    modal.removeEventListener('click', handleBackdropClick);
  };
}

/**
 * Close photo modal
 */
export function closePhotoModal() {
  const modal = document.getElementById('photo-modal');
  const img = document.getElementById('photo-display');

  if (!modal) return;

  // Cleanup listeners
  if (modal._cleanup) {
    modal._cleanup();
    delete modal._cleanup;
  }

  // Hide modal
  modal.classList.add('hidden');

  // Clear image
  if (img) {
    img.src = '';
    img.alt = '';
  }

  // Revoke object URL
  if (currentPhotoURL) {
    revokeFileURL(currentPhotoURL);
    currentPhotoURL = null;
  }
}

/**
 * Check if modal is open
 * @returns {boolean} True if modal is open
 */
export function isPhotoModalOpen() {
  const modal = document.getElementById('photo-modal');
  return modal && !modal.classList.contains('hidden');
}

// Made with Bob
