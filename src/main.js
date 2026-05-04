// Photo Album Organizer - Main Application Entry Point
import { initDatabase, db } from './db/init.js';
import { createAlbum, getAlbums } from './services/album-service.js';
import { addPhoto, generateThumbnail, addPhotoToAlbum, getAlbumPhotos } from './services/photo-service.js';
import { selectPhotos } from './services/storage-service.js';
import { renderAlbumList, showCreateAlbumModal, updateAlbumPhotoCount } from './ui/album-list.js';
import { renderPhotoGrid, addPhotoToGrid, removePhotoFromGrid, updatePhotoThumbnail, getPhotoFile } from './ui/photo-grid.js';
import { showPhotoModal } from './ui/photo-modal.js';
import { formatErrorMessage } from './utils/errors.js';
import { searchAlbums } from './utils/search.js';
import { initDefaultShortcuts, showKeyboardHelp } from './utils/keyboard.js';
import { showExportImportModal } from './utils/export-import.js';
import { debounce } from './utils/debounce.js';
import { showSuccess, showError, showInfo } from './ui/toast.js';

// Import styles
import './styles/main.css';
import './styles/albums.css';
import './styles/photos.css';
import './styles/modal.css';

// Application state
let currentAlbum = null;
let isInitialized = false;
let allAlbums = [];
let searchQuery = '';

/**
 * Initialize the application
 */
async function initApp() {
  try {
    console.log('Initializing Photo Album Organizer...');

    // Initialize database
    await initDatabase();

    // Setup UI event listeners
    setupEventListeners();

    // Initialize keyboard shortcuts
    initKeyboardShortcuts();

    // Load initial album list
    await loadAlbumList();

    isInitialized = true;
    console.log('Application initialized successfully');
  } catch (error) {
    console.error('Failed to initialize application:', error);
    showErrorMessage('Failed to initialize application', error);
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Create album button
  const createAlbumBtn = document.getElementById('create-album-btn');
  if (createAlbumBtn) {
    createAlbumBtn.addEventListener('click', handleCreateAlbum);
  }

  // Add search input to header
  const header = document.querySelector('header');
  if (header && !document.getElementById('album-search')) {
    const searchContainer = document.createElement('div');
    searchContainer.className = 'search-container';
    searchContainer.innerHTML = `
      <input
        type="text"
        id="album-search"
        class="search-input"
        placeholder="Search albums..."
        aria-label="Search albums"
      />
    `;
    header.appendChild(searchContainer);

    // Add search event listener with debounce
    const searchInput = document.getElementById('album-search');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(handleSearch, 300));
    }
  }

  // Add menu button for additional features
  if (header && !document.getElementById('menu-btn')) {
    const menuBtn = document.createElement('button');
    menuBtn.id = 'menu-btn';
    menuBtn.className = 'btn-secondary';
    menuBtn.textContent = '⋮ Menu';
    menuBtn.addEventListener('click', showMenu);
    header.appendChild(menuBtn);
  }
}

/**
 * Initialize keyboard shortcuts
 */
function initKeyboardShortcuts() {
  initDefaultShortcuts({
    onCreateAlbum: handleCreateAlbum,
    onSearch: () => document.getElementById('album-search')?.focus(),
    onEscape: handleEscape,
    onHelp: showKeyboardHelp
  });
}

/**
 * Handle search input
 */
async function handleSearch(event) {
  searchQuery = event.target.value;
  await loadAlbumList();
}

/**
 * Handle escape key
 */
function handleEscape() {
  // Close any open modals
  const modals = document.querySelectorAll('.modal, .keyboard-help-modal');
  modals.forEach(modal => modal.remove());
  
  // Clear search
  const searchInput = document.getElementById('album-search');
  if (searchInput && searchInput.value) {
    searchInput.value = '';
    searchQuery = '';
    loadAlbumList();
  }
}

/**
 * Show menu with additional options
 */
function showMenu() {
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.innerHTML = `
    <button id="menu-export-import">Export/Import Database</button>
    <button id="menu-keyboard-help">Keyboard Shortcuts</button>
    <button id="menu-storage-stats">Storage Statistics</button>
  `;
  
  // Position menu
  const menuBtn = document.getElementById('menu-btn');
  const rect = menuBtn.getBoundingClientRect();
  menu.style.position = 'absolute';
  menu.style.top = `${rect.bottom + 5}px`;
  menu.style.right = '10px';
  
  document.body.appendChild(menu);
  
  // Menu item handlers
  menu.querySelector('#menu-export-import').addEventListener('click', () => {
    menu.remove();
    showExportImportModal(db, loadAlbumList);
  });
  
  menu.querySelector('#menu-keyboard-help').addEventListener('click', () => {
    menu.remove();
    showKeyboardHelp();
  });
  
  menu.querySelector('#menu-storage-stats').addEventListener('click', () => {
    menu.remove();
    showStorageStatsModal();
  });
  
  // Close menu on outside click
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 0);
}

/**
 * Show storage statistics modal
 */
async function showStorageStatsModal() {
  const { getStorageStats, getDatabaseSizeBreakdown, renderStorageStats } = await import('./utils/storage-stats.js');
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content">
      <div id="storage-stats-container"></div>
      <button class="btn-primary" onclick="this.closest('.modal').remove()">Close</button>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  const container = modal.querySelector('#storage-stats-container');
  const stats = await getStorageStats();
  const dbStats = await getDatabaseSizeBreakdown(db);
  renderStorageStats(container, stats, dbStats);
}

/**
 * Load and render album list
 */
async function loadAlbumList() {
  const container = document.getElementById('album-list');
  if (!container) return;

  try {
    // Get all albums
    allAlbums = await getAlbums();
    
    // Apply search filter
    let filteredAlbums = allAlbums;
    if (searchQuery) {
      filteredAlbums = searchAlbums(allAlbums, searchQuery);
    }
    
    // Temporarily set albums for rendering
    const originalGetAlbums = window.getAlbumsForRender;
    window.getAlbumsForRender = () => Promise.resolve(filteredAlbums);
    
    await renderAlbumList(container, {
      grouped: true,
      onAlbumClick: handleAlbumClick,
      onDeleteClick: handleAlbumDelete
    });
  } catch (error) {
    console.error('Failed to load album list:', error);
    showError('Failed to load albums', error);
  }
}

/**
 * Handle create album button click
 */
function handleCreateAlbum() {
  showCreateAlbumModal(async (name) => {
    try {
      const album = await createAlbum(name);
      console.log('Album created:', album);
      
      // Reload album list
      await loadAlbumList();
      
      // Show success message
      showSuccess(`Album "${name}" created successfully`);
    } catch (error) {
      console.error('Failed to create album:', error);
      throw error; // Let modal handle the error
    }
  });
}

/**
 * Handle album click - open album view
 */
async function handleAlbumClick(album) {
  currentAlbum = album;
  console.log('Opening album:', album);

  try {
    // Update UI to show album view
    const container = document.getElementById('album-list');
    if (!container) return;

    // Create album view
    container.innerHTML = `
      <div class="album-view">
        <div class="album-header">
          <button id="back-to-albums" class="btn-secondary">← Back to Albums</button>
          <h2>${escapeHtml(album.name)}</h2>
          <button id="add-photos-btn" class="btn-primary">Add Photos</button>
        </div>
        <div id="photo-container" class="photo-container"></div>
      </div>
    `;

    // Setup album view event listeners
    document.getElementById('back-to-albums')?.addEventListener('click', () => {
      currentAlbum = null;
      loadAlbumList();
    });

    document.getElementById('add-photos-btn')?.addEventListener('click', () => {
      handleAddPhotos(album.id);
    });

    // Load photos
    const photoContainer = document.getElementById('photo-container');
    if (photoContainer) {
      await renderPhotoGrid(photoContainer, album.id, {
        onPhotoClick: handlePhotoClick,
        onPhotoRemove: (photo) => handlePhotoRemove(album.id, photo)
      });
    }
  } catch (error) {
    console.error('Failed to open album:', error);
    showError('Failed to open album', error);
  }
}

/**
 * Handle album delete
 */
async function handleAlbumDelete(album) {
  console.log('Album deleted:', album);
  await loadAlbumList();
  showSuccess(`Album "${album.name}" deleted`);
}

/**
 * Handle add photos to album
 */
async function handleAddPhotos(albumId) {
  try {
    // Select photos
    const files = await selectPhotos(true);
    if (files.length === 0) return;

    console.log(`Adding ${files.length} photos to album ${albumId}`);

    const photoContainer = document.getElementById('photo-container');
    if (!photoContainer) return;

    // Add each photo
    for (const file of files) {
      try {
        // Add photo to database
        const photo = await addPhoto(file);
        
        // Add to album
        await addPhotoToAlbum(albumId, photo.id);
        
        // Add to grid
        addPhotoToGrid(photoContainer, photo, file);
        
        // Generate thumbnail asynchronously
        generateThumbnail(photo.id, file).then(thumbnailData => {
          updatePhotoThumbnail(photo.id, thumbnailData);
        }).catch(err => {
          console.error('Failed to generate thumbnail:', err);
        });
      } catch (error) {
        console.error(`Failed to add photo ${file.name}:`, error);
        showError(`Failed to add ${file.name}`, error);
      }
    }

    // Update album photo count
    const photos = await getAlbumPhotos(albumId);
    updateAlbumPhotoCount(albumId, photos.length);

    showSuccess(`Added ${files.length} photo${files.length !== 1 ? 's' : ''}`);
  } catch (error) {
    console.error('Failed to add photos:', error);
    showError('Failed to add photos', error);
  }
}

/**
 * Handle photo click - show full size
 */
function handlePhotoClick(photo) {
  const file = getPhotoFile(photo.id);
  showPhotoModal(photo, file);
}

/**
 * Handle photo remove from album
 */
async function handlePhotoRemove(albumId, photo) {
  console.log('Photo removed from album:', photo);
  removePhotoFromGrid(photo.id);
  
  // Update album photo count
  const photos = await getAlbumPhotos(albumId);
  updateAlbumPhotoCount(albumId, photos.length);
  
  showSuccess('Photo removed from album');
}

/**
 * Show error message
 */
function showError(title, error) {
  const message = error ? formatErrorMessage(error) : 'An error occurred';
  alert(`${title}\n\n${message}`);
}

/**
 * Show success message
 */
function showSuccess(message) {
  // Simple console log for now - can be enhanced with toast notifications
  console.log('✓', message);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// Export for debugging
window.photoAlbumApp = {
  loadAlbumList,
  currentAlbum: () => currentAlbum,
  isInitialized: () => isInitialized
};

// Made with Bob
