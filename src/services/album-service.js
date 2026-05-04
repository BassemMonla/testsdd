// Album service - CRUD operations for albums
import { db } from '../db/init.js';
import { DuplicateError, NotFoundError, ConcurrencyError } from '../utils/errors.js';
import { cacheQuery, getCachedQuery, invalidateQueryCache } from '../utils/cache.js';

/**
 * Create a new album
 * @param {string} name - Album name
 * @returns {Promise<Object>} Created album
 */
export async function createAlbum(name) {
  // Check for duplicate name
  const existing = await db.albums.where('name').equals(name).first();
  if (existing) {
    throw new DuplicateError(`Album "${name}" already exists`);
  }

  // Get max display_order
  const maxOrder = await db.albums.orderBy('display_order').last();
  const displayOrder = maxOrder ? maxOrder.display_order + 1 : 0;

  const now = new Date().toISOString();
  const album = {
    name,
    created_at: now,
    updated_at: now,
    display_order: displayOrder,
    version: 1
  };

  const id = await db.albums.add(album);
  
  // Invalidate album list cache
  invalidateQueryCache('albums:*');
  
  return { id, ...album };
}

/**
 * Get all albums ordered by display_order
 * @returns {Promise<Array>} List of albums with photo counts
 */
export async function getAlbums() {
  // Check cache first
  const cacheKey = 'albums:list';
  const cached = getCachedQuery(cacheKey);
  if (cached) {
    return cached;
  }
  
  const albums = await db.albums.orderBy('display_order').toArray();
  
  // Get photo counts for each album
  const albumsWithCounts = await Promise.all(
    albums.map(async (album) => {
      const count = await db.album_photos.where('album_id').equals(album.id).count();
      return { ...album, photo_count: count };
    })
  );
  
  // Cache the result for 5 minutes
  cacheQuery(cacheKey, albumsWithCounts, 300000);
  
  return albumsWithCounts;
}

/**
 * Get a single album by ID
 * @param {number} id - Album ID
 * @returns {Promise<Object>} Album
 */
export async function getAlbum(id) {
  const album = await db.albums.get(id);
  if (!album) {
    throw new NotFoundError(`Album with ID ${id} not found`);
  }
  
  const photoCount = await db.album_photos.where('album_id').equals(id).count();
  return { ...album, photo_count: photoCount };
}

/**
 * Update an album
 * @param {number} id - Album ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Updated album
 */
export async function updateAlbum(id, updates) {
  const album = await db.albums.get(id);
  if (!album) {
    throw new NotFoundError(`Album with ID ${id} not found`);
  }

  // Check version for optimistic concurrency control
  if (updates.version !== undefined && updates.version !== album.version) {
    throw new ConcurrencyError('Album was modified by another process');
  }

  // Check for duplicate name if name is being updated
  if (updates.name && updates.name !== album.name) {
    const existing = await db.albums.where('name').equals(updates.name).first();
    if (existing) {
      throw new DuplicateError(`Album "${updates.name}" already exists`);
    }
  }

  const updatedAlbum = {
    ...album,
    ...updates,
    updated_at: new Date().toISOString(),
    version: album.version + 1
  };

  await db.albums.update(id, updatedAlbum);
  return updatedAlbum;
}

/**
 * Delete an album and its photo associations
 * @param {number} id - Album ID
 */
export async function deleteAlbum(id) {
  const album = await db.albums.get(id);
  if (!album) {
    throw new NotFoundError(`Album with ID ${id} not found`);
  }

  await db.transaction('rw', db.albums, db.album_photos, async () => {
    // Delete album-photo associations
    await db.album_photos.where('album_id').equals(id).delete();
    // Delete album
    await db.albums.delete(id);
  });
}

/**
 * Reorder albums
 * @param {Array<{id: number, display_order: number}>} orders - New order
 */
export async function reorderAlbums(orders) {
  await db.transaction('rw', db.albums, async () => {
    for (const { id, display_order } of orders) {
      await db.albums.update(id, { 
        display_order,
        updated_at: new Date().toISOString()
      });
    }
  });
}

/**
 * Get albums grouped by date
 * @returns {Promise<Object>} Albums grouped by date group
 */
export async function getAlbumsGroupedByDate() {
  const albums = await getAlbums();
  
  const groups = {
    'Today': [],
    'This Week': [],
    'This Month': [],
    'Earlier': []
  };
  
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  for (const album of albums) {
    const createdAt = new Date(album.created_at);
    
    if (createdAt >= today) {
      groups['Today'].push(album);
    } else if (createdAt >= weekAgo) {
      groups['This Week'].push(album);
    } else if (createdAt >= monthAgo) {
      groups['This Month'].push(album);
    } else {
      groups['Earlier'].push(album);
    }
  }
  
  return groups;
}

// Made with Bob
