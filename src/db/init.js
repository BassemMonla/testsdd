// Database initialization with Dexie.js (IndexedDB wrapper)
import Dexie from 'dexie';

// Create database instance
export const db = new Dexie('PhotoAlbumOrganizer');

// Define schema
db.version(1).stores({
  albums: '++id, name, created_at, updated_at, display_order, version',
  photos: '++id, filename, file_size, mime_type, width, height, taken_at, added_at, thumbnail_data',
  album_photos: '++id, album_id, photo_id, added_at, display_order'
});

/**
 * Initialize the database
 * @returns {Promise<Dexie>} The initialized database instance
 */
export async function initDatabase() {
  try {
    // Open the database
    await db.open();
    console.log('Database initialized successfully');
    return db;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

/**
 * Get the database instance
 * @returns {Dexie} The database instance
 */
export function getDatabase() {
  return db;
}

/**
 * Close the database connection
 */
export async function closeDatabase() {
  await db.close();
}

/**
 * Clear all data from the database (for testing)
 */
export async function clearDatabase() {
  await db.albums.clear();
  await db.photos.clear();
  await db.album_photos.clear();
}

/**
 * Export database to JSON
 * @returns {Promise<Object>} Database export
 */
export async function exportDatabase() {
  const [albums, photos, album_photos] = await Promise.all([
    db.albums.toArray(),
    db.photos.toArray(),
    db.album_photos.toArray()
  ]);
  
  return {
    version: 1,
    exported_at: new Date().toISOString(),
    albums,
    photos,
    album_photos
  };
}

/**
 * Import database from JSON
 * @param {Object} data - Database export data
 */
export async function importDatabase(data) {
  if (data.version !== 1) {
    throw new Error('Unsupported database version');
  }
  
  await db.transaction('rw', db.albums, db.photos, db.album_photos, async () => {
    // Clear existing data
    await clearDatabase();
    
    // Import new data
    if (data.albums?.length) await db.albums.bulkAdd(data.albums);
    if (data.photos?.length) await db.photos.bulkAdd(data.photos);
    if (data.album_photos?.length) await db.album_photos.bulkAdd(data.album_photos);
  });
}

// Made with Bob
