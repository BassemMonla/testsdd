// Database export/import utility

/**
 * Export database to JSON
 * @param {Object} db - Dexie database instance
 * @returns {Promise<Object>} Exported data
 */
export async function exportDatabase(db) {
  try {
    const data = {
      version: 1,
      exportDate: new Date().toISOString(),
      albums: await db.albums.toArray(),
      photos: await db.photos.toArray(),
      album_photos: await db.album_photos.toArray()
    };

    return data;
  } catch (error) {
    console.error('Failed to export database:', error);
    throw new Error('Failed to export database: ' + error.message);
  }
}

/**
 * Import database from JSON
 * @param {Object} db - Dexie database instance
 * @param {Object} data - Data to import
 * @param {boolean} clearExisting - Whether to clear existing data
 * @returns {Promise<Object>} Import statistics
 */
export async function importDatabase(db, data, clearExisting = false) {
  try {
    // Validate data structure
    if (!data.albums || !data.photos || !data.album_photos) {
      throw new Error('Invalid export file format');
    }

    const stats = {
      albums: 0,
      photos: 0,
      album_photos: 0
    };

    await db.transaction('rw', db.albums, db.photos, db.album_photos, async () => {
      // Clear existing data if requested
      if (clearExisting) {
        await db.album_photos.clear();
        await db.photos.clear();
        await db.albums.clear();
      }

      // Import albums
      for (const album of data.albums) {
        await db.albums.put(album);
        stats.albums++;
      }

      // Import photos
      for (const photo of data.photos) {
        await db.photos.put(photo);
        stats.photos++;
      }

      // Import album-photo associations
      for (const albumPhoto of data.album_photos) {
        await db.album_photos.put(albumPhoto);
        stats.album_photos++;
      }
    });

    return stats;
  } catch (error) {
    console.error('Failed to import database:', error);
    throw new Error('Failed to import database: ' + error.message);
  }
}

/**
 * Download database as JSON file
 * @param {Object} db - Dexie database instance
 * @param {string} filename - Filename for download
 */
export async function downloadDatabase(db, filename = 'photo-album-backup.json') {
  try {
    const data = await exportDatabase(db);
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to download database:', error);
    throw error;
  }
}

/**
 * Upload and import database from JSON file
 * @param {Object} db - Dexie database instance
 * @param {boolean} clearExisting - Whether to clear existing data
 * @returns {Promise<Object>} Import statistics
 */
export async function uploadDatabase(db, clearExisting = false) {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = async (e) => {
      try {
        const file = e.target.files[0];
        if (!file) {
          reject(new Error('No file selected'));
          return;
        }

        const text = await file.text();
        const data = JSON.parse(text);
        const stats = await importDatabase(db, data, clearExisting);
        resolve(stats);
      } catch (error) {
        reject(error);
      }
    };

    input.click();
  });
}

/**
 * Show export/import modal
 * @param {Object} db - Dexie database instance
 * @param {Function} onComplete - Callback when operation completes
 */
export function showExportImportModal(db, onComplete) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content">
      <h2>Export / Import Database</h2>
      
      <div class="export-import-section">
        <h3>Export</h3>
        <p>Download your albums and photos as a JSON file</p>
        <button id="export-btn" class="btn-primary">Export Database</button>
      </div>
      
      <div class="export-import-section">
        <h3>Import</h3>
        <p>Import albums and photos from a JSON file</p>
        <div class="import-options">
          <label>
            <input type="checkbox" id="clear-existing" />
            Clear existing data before import
          </label>
        </div>
        <button id="import-btn" class="btn-primary">Import Database</button>
      </div>
      
      <button id="close-export-import" class="btn-secondary">Close</button>
    </div>
  `;

  document.body.appendChild(modal);

  // Export button
  modal.querySelector('#export-btn').addEventListener('click', async () => {
    try {
      await downloadDatabase(db);
      alert('Database exported successfully');
    } catch (error) {
      alert('Failed to export database: ' + error.message);
    }
  });

  // Import button
  modal.querySelector('#import-btn').addEventListener('click', async () => {
    try {
      const clearExisting = modal.querySelector('#clear-existing').checked;
      const stats = await uploadDatabase(db, clearExisting);
      alert(`Database imported successfully:\n${stats.albums} albums\n${stats.photos} photos\n${stats.album_photos} associations`);
      modal.remove();
      if (onComplete) onComplete();
    } catch (error) {
      alert('Failed to import database: ' + error.message);
    }
  });

  // Close button
  modal.querySelector('#close-export-import').addEventListener('click', () => {
    modal.remove();
  });
}

// Made with Bob
