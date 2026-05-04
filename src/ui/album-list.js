// Album list UI component
import { getAlbums, getAlbumsGroupedByDate, deleteAlbum, reorderAlbums } from '../services/album-service.js';
import { formatDate } from '../utils/date-utils.js';
import { formatErrorMessage } from '../utils/errors.js';
import { initDragDrop, cleanupDragDrop } from '../utils/drag-drop.js';

/**
 * Render album list
 * @param {HTMLElement} container - Container element
 * @param {Object} options - Render options
 */
export async function renderAlbumList(container, options = {}) {
  const { grouped = false, onAlbumClick = null, onDeleteClick = null, enableDragDrop = true } = options;

  try {
    // Clean up existing drag-drop listeners
    cleanupDragDrop(container);

    if (grouped) {
      await renderGroupedAlbumList(container, { onAlbumClick, onDeleteClick, enableDragDrop });
    } else {
      await renderFlatAlbumList(container, { onAlbumClick, onDeleteClick, enableDragDrop });
    }
  } catch (error) {
    console.error('Failed to render album list:', error);
    container.innerHTML = `
      <div class="empty-state">
        <h3>Error loading albums</h3>
        <p>${formatErrorMessage(error)}</p>
      </div>
    `;
  }
}

/**
 * Render flat album list (ungrouped)
 */
async function renderFlatAlbumList(container, options = {}) {
  const { onAlbumClick = null, onDeleteClick = null, enableDragDrop = true } = options;
  const albums = await getAlbums();

  if (albums.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No albums yet</h3>
        <p>Create your first album to get started</p>
      </div>
    `;
    return;
  }

  const albumsHTML = albums.map(album => createAlbumCard(album)).join('');
  container.innerHTML = albumsHTML;

  // Attach event listeners
  attachAlbumEventListeners(container, albums, { onAlbumClick, onDeleteClick });

  // Initialize drag and drop
  if (enableDragDrop) {
    initDragDrop(container, handleReorder);
  }
}

/**
 * Render albums grouped by date
 */
async function renderGroupedAlbumList(container, options = {}) {
  const { onAlbumClick = null, onDeleteClick = null, enableDragDrop = true } = options;
  const groups = await getAlbumsGroupedByDate();

  // Check if there are any albums
  const totalAlbums = Object.values(groups).reduce((sum, albums) => sum + albums.length, 0);
  if (totalAlbums === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No albums yet</h3>
        <p>Create your first album to get started</p>
      </div>
    `;
    return;
  }

  // Render groups
  const groupOrder = ['Today', 'This Week', 'This Month', 'Earlier'];
  let html = '';
  const allAlbums = [];

  for (const groupName of groupOrder) {
    const albums = groups[groupName];
    if (albums && albums.length > 0) {
      html += `
        <div class="album-group">
          <h2 class="album-group-header">${groupName}</h2>
          <div class="album-group-content" data-group="${groupName}">
            ${albums.map(album => createAlbumCard(album)).join('')}
          </div>
        </div>
      `;
      allAlbums.push(...albums);
    }
  }

  container.innerHTML = html;

  // Attach event listeners
  attachAlbumEventListeners(container, allAlbums, { onAlbumClick, onDeleteClick });

  // Initialize drag and drop for each group
  if (enableDragDrop) {
    const groupContents = container.querySelectorAll('.album-group-content');
    groupContents.forEach(groupContent => {
      initDragDrop(groupContent, handleReorder);
    });
  }
}

/**
 * Attach event listeners to album cards
 */
function attachAlbumEventListeners(container, albums, options = {}) {
  const { onAlbumClick = null, onDeleteClick = null } = options;

  albums.forEach(album => {
    const card = container.querySelector(`[data-album-id="${album.id}"]`);
    
    if (card && onAlbumClick) {
      card.addEventListener('click', (e) => {
        if (!e.target.closest('.album-delete-btn')) {
          onAlbumClick(album);
        }
      });
    }

    const deleteBtn = card?.querySelector('.album-delete-btn');
    if (deleteBtn && onDeleteClick) {
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        
        if (confirm(`Delete album "${album.name}"?`)) {
          try {
            await deleteAlbum(album.id);
            onDeleteClick(album);
          } catch (error) {
            alert(formatErrorMessage(error));
          }
        }
      });
    }
  });
}

/**
 * Create album card HTML
 * @param {Object} album - Album data
 * @returns {string} HTML string
 */
function createAlbumCard(album) {
  const photoCount = album.photo_count || 0;
  const photoText = photoCount === 1 ? '1 photo' : `${photoCount} photos`;

  return `
    <div class="album-card" data-album-id="${album.id}" draggable="true">
      <div class="album-drag-handle" title="Drag to reorder">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M7 2a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0zM7 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0zM7 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/>
        </svg>
      </div>
      <div class="album-thumbnail">
        ${photoCount > 0 
          ? '<div class="album-preview">📷</div>' 
          : '<div class="album-empty">Empty</div>'
        }
      </div>
      <div class="album-info">
        <h3 class="album-name">${escapeHtml(album.name)}</h3>
        <p class="album-meta">
          <span class="album-photo-count">${photoText}</span>
          <span class="album-date">${formatDate(album.created_at)}</span>
        </p>
      </div>
      <button class="album-delete-btn" title="Delete album">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
          <path fill-rule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
        </svg>
      </button>
    </div>
  `;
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
 * Show album creation modal
 * @param {Function} onSubmit - Callback when album is created
 */
export function showCreateAlbumModal(onSubmit) {
  const modal = document.getElementById('album-modal');
  const input = document.getElementById('album-name-input');
  const saveBtn = document.getElementById('save-album-btn');
  const cancelBtn = document.getElementById('cancel-album-btn');

  // Reset input
  input.value = '';
  modal.classList.remove('hidden');
  input.focus();

  // Handle save
  const handleSave = async () => {
    const name = input.value.trim();
    if (!name) {
      alert('Please enter an album name');
      return;
    }

    try {
      await onSubmit(name);
      modal.classList.add('hidden');
      cleanup();
    } catch (error) {
      alert(formatErrorMessage(error));
    }
  };

  // Handle cancel
  const handleCancel = () => {
    modal.classList.add('hidden');
    cleanup();
  };

  // Handle Enter key
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  // Attach listeners
  saveBtn.addEventListener('click', handleSave);
  cancelBtn.addEventListener('click', handleCancel);
  input.addEventListener('keypress', handleKeyPress);

  // Cleanup function
  function cleanup() {
    saveBtn.removeEventListener('click', handleSave);
    cancelBtn.removeEventListener('click', handleCancel);
    input.removeEventListener('keypress', handleKeyPress);
  }
}

/**
 * Update album card photo count
 * @param {number} albumId - Album ID
 * @param {number} count - New photo count
 */
export function updateAlbumPhotoCount(albumId, count) {
  const card = document.querySelector(`[data-album-id="${albumId}"]`);
  if (!card) return;

  const countEl = card.querySelector('.album-photo-count');
  if (countEl) {
    const photoText = count === 1 ? '1 photo' : `${count} photos`;
    countEl.textContent = photoText;
  }

  const thumbnail = card.querySelector('.album-thumbnail');
  if (thumbnail) {
    thumbnail.innerHTML = count > 0 
      ? '<div class="album-preview">📷</div>' 
      : '<div class="album-empty">Empty</div>';
  }
}

/**
 * Handle album reorder
 * @param {Array} newOrder - Array of {id, display_order} objects
 */
async function handleReorder(newOrder) {
  try {
    await reorderAlbums(newOrder);
  } catch (error) {
    console.error('Failed to reorder albums:', error);
    alert(formatErrorMessage(error));
  }
}

// Made with Bob
