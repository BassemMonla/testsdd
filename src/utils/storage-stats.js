// Storage statistics utility

/**
 * Get storage usage statistics
 * @returns {Promise<Object>} Storage statistics
 */
export async function getStorageStats() {
  if (!navigator.storage || !navigator.storage.estimate) {
    return {
      supported: false,
      usage: 0,
      quota: 0,
      percentUsed: 0
    };
  }

  try {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage || 0;
    const quota = estimate.quota || 0;
    const percentUsed = quota > 0 ? (usage / quota) * 100 : 0;

    return {
      supported: true,
      usage,
      quota,
      percentUsed,
      usageFormatted: formatBytes(usage),
      quotaFormatted: formatBytes(quota)
    };
  } catch (error) {
    console.error('Failed to get storage estimate:', error);
    return {
      supported: false,
      usage: 0,
      quota: 0,
      percentUsed: 0
    };
  }
}

/**
 * Format bytes to human-readable string
 * @param {number} bytes - Number of bytes
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted string
 */
export function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Get database size breakdown
 * @param {Object} db - Dexie database instance
 * @returns {Promise<Object>} Size breakdown by table
 */
export async function getDatabaseSizeBreakdown(db) {
  const breakdown = {
    albums: 0,
    photos: 0,
    album_photos: 0,
    total: 0
  };

  try {
    // Get counts
    const albumCount = await db.albums.count();
    const photoCount = await db.photos.count();
    const albumPhotoCount = await db.album_photos.count();

    // Estimate sizes (rough approximation)
    // Album: ~200 bytes per record
    // Photo: ~50KB per record (with thumbnail)
    // Album-Photo: ~100 bytes per record
    breakdown.albums = albumCount * 200;
    breakdown.photos = photoCount * 50000;
    breakdown.album_photos = albumPhotoCount * 100;
    breakdown.total = breakdown.albums + breakdown.photos + breakdown.album_photos;

    // Add formatted versions
    breakdown.albumsFormatted = formatBytes(breakdown.albums);
    breakdown.photosFormatted = formatBytes(breakdown.photos);
    breakdown.album_photosFormatted = formatBytes(breakdown.album_photos);
    breakdown.totalFormatted = formatBytes(breakdown.total);

    // Add counts
    breakdown.albumCount = albumCount;
    breakdown.photoCount = photoCount;
    breakdown.albumPhotoCount = albumPhotoCount;

    return breakdown;
  } catch (error) {
    console.error('Failed to get database size breakdown:', error);
    return breakdown;
  }
}

/**
 * Render storage statistics UI
 * @param {HTMLElement} container - Container element
 * @param {Object} stats - Storage statistics
 * @param {Object} dbStats - Database statistics
 */
export function renderStorageStats(container, stats, dbStats) {
  const html = `
    <div class="storage-stats">
      <h3>Storage Statistics</h3>
      
      ${stats.supported ? `
        <div class="storage-overview">
          <div class="storage-bar">
            <div class="storage-bar-fill" style="width: ${Math.min(stats.percentUsed, 100)}%"></div>
          </div>
          <div class="storage-info">
            <span>${stats.usageFormatted} used of ${stats.quotaFormatted}</span>
            <span>${stats.percentUsed.toFixed(1)}% used</span>
          </div>
        </div>
      ` : `
        <p class="storage-not-supported">Storage API not supported</p>
      `}
      
      <div class="database-stats">
        <h4>Database Breakdown</h4>
        <div class="stat-item">
          <span>Albums</span>
          <span>${dbStats.albumCount} (${dbStats.albumsFormatted})</span>
        </div>
        <div class="stat-item">
          <span>Photos</span>
          <span>${dbStats.photoCount} (${dbStats.photosFormatted})</span>
        </div>
        <div class="stat-item">
          <span>Album-Photo Links</span>
          <span>${dbStats.albumPhotoCount} (${dbStats.album_photosFormatted})</span>
        </div>
        <div class="stat-item stat-total">
          <span>Total Estimated</span>
          <span>${dbStats.totalFormatted}</span>
        </div>
      </div>
    </div>
  `;
  
  container.innerHTML = html;
}

// Made with Bob
