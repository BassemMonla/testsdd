// Photo grid UI component
import { getAlbumPhotos, removePhotoFromAlbum } from '../services/photo-service.js';
import { createFileURL } from '../services/storage-service.js';
import { formatErrorMessage } from '../utils/errors.js';

// Store file objects for photos
const photoFiles = new Map();

/**
 * Render photo grid for an album
 * @param {HTMLElement} container - Container element
 * @param {number} albumId - Album ID
 * @param {Object} options - Render options
 */
export async function renderPhotoGrid(container, albumId, options = {}) {
  const { onPhotoClick = null, onPhotoRemove = null } = options;

  try {
    const photos = await getAlbumPhotos(albumId);

    if (photos.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No photos in this album</h3>
          <p>Add photos to get started</p>
        </div>
      `;
      return;
    }

    const gridHTML = `
      <div class="photo-grid">
        ${photos.map(photo => createPhotoTile(photo)).join('')}
      </div>
    `;
    container.innerHTML = gridHTML;

    // Attach event listeners
    photos.forEach(photo => {
      const tile = container.querySelector(`[data-photo-id="${photo.id}"]`);
      
      if (tile && onPhotoClick) {
        const img = tile.querySelector('.photo-tile-img');
        img?.addEventListener('click', () => {
          onPhotoClick(photo);
        });
      }

      const removeBtn = tile?.querySelector('.photo-remove-btn');
      if (removeBtn && onPhotoRemove) {
        removeBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          
          if (confirm('Remove this photo from the album?')) {
            try {
              await removePhotoFromAlbum(albumId, photo.id);
              onPhotoRemove(photo);
            } catch (error) {
              alert(formatErrorMessage(error));
            }
          }
        });
      }
    });
  } catch (error) {
    console.error('Failed to render photo grid:', error);
    container.innerHTML = `
      <div class="empty-state">
        <h3>Error loading photos</h3>
        <p>${formatErrorMessage(error)}</p>
      </div>
    `;
  }
}

/**
 * Create photo tile HTML
 * @param {Object} photo - Photo data
 * @returns {string} HTML string
 */
function createPhotoTile(photo) {
  const thumbnailSrc = photo.thumbnail_data || '';
  const dimensions = photo.width && photo.height 
    ? `${photo.width}×${photo.height}` 
    : '';

  return `
    <div class="photo-tile" data-photo-id="${photo.id}">
      <div class="photo-tile-wrapper">
        ${thumbnailSrc 
          ? `<img class="photo-tile-img" src="${thumbnailSrc}" alt="${escapeHtml(photo.file_name)}" loading="lazy">`
          : '<div class="photo-tile-placeholder">Loading...</div>'
        }
        <button class="photo-remove-btn" title="Remove from album">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z"/>
          </svg>
        </button>
      </div>
      <div class="photo-tile-info">
        <span class="photo-tile-name" title="${escapeHtml(photo.file_name)}">
          ${escapeHtml(truncateFilename(photo.file_name, 20))}
        </span>
        ${dimensions ? `<span class="photo-tile-dimensions">${dimensions}</span>` : ''}
      </div>
    </div>
  `;
}

/**
 * Add photo to grid
 * @param {HTMLElement} container - Container element
 * @param {Object} photo - Photo data
 * @param {File} file - Photo file object
 */
export function addPhotoToGrid(container, photo, file) {
  // Store file for later use
  photoFiles.set(photo.id, file);

  const grid = container.querySelector('.photo-grid');
  if (!grid) {
    // Create grid if it doesn't exist
    container.innerHTML = '<div class="photo-grid"></div>';
    const newGrid = container.querySelector('.photo-grid');
    newGrid.innerHTML = createPhotoTile(photo);
  } else {
    // Add to existing grid
    const tileHTML = createPhotoTile(photo);
    grid.insertAdjacentHTML('beforeend', tileHTML);
  }
}

/**
 * Remove photo from grid
 * @param {number} photoId - Photo ID
 */
export function removePhotoFromGrid(photoId) {
  const tile = document.querySelector(`[data-photo-id="${photoId}"]`);
  if (tile) {
    tile.remove();
    photoFiles.delete(photoId);
  }

  // Check if grid is now empty
  const grid = document.querySelector('.photo-grid');
  if (grid && grid.children.length === 0) {
    grid.parentElement.innerHTML = `
      <div class="empty-state">
        <h3>No photos in this album</h3>
        <p>Add photos to get started</p>
      </div>
    `;
  }
}

/**
 * Get stored file for photo
 * @param {number} photoId - Photo ID
 * @returns {File|null} File object or null
 */
export function getPhotoFile(photoId) {
  return photoFiles.get(photoId) || null;
}

/**
 * Clear all stored photo files
 */
export function clearPhotoFiles() {
  photoFiles.clear();
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Truncate filename for display
 * @param {string} filename - Filename
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated filename
 */
function truncateFilename(filename, maxLength) {
  if (filename.length <= maxLength) {
    return filename;
  }

  const ext = filename.split('.').pop();
  const nameWithoutExt = filename.slice(0, filename.length - ext.length - 1);
  const truncated = nameWithoutExt.slice(0, maxLength - ext.length - 4) + '...';
  
  return `${truncated}.${ext}`;
}

/**
 * Update photo tile thumbnail
 * @param {number} photoId - Photo ID
 * @param {string} thumbnailData - Thumbnail data URL
 */
export function updatePhotoThumbnail(photoId, thumbnailData) {
  const tile = document.querySelector(`[data-photo-id="${photoId}"]`);
  if (!tile) return;

  const wrapper = tile.querySelector('.photo-tile-wrapper');
  if (wrapper) {
    const img = wrapper.querySelector('.photo-tile-img');
    if (img) {
      img.src = thumbnailData;
    } else {
      // Replace placeholder with image
      wrapper.innerHTML = `
        <img class="photo-tile-img" src="${thumbnailData}" alt="Photo" loading="lazy">
        <button class="photo-remove-btn" title="Remove from album">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z"/>
          </svg>
        </button>
      `;
    }
  }
}

// Made with Bob
