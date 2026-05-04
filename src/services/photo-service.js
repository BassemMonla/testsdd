// Photo service - Photo management and thumbnail generation
import { db } from '../db/init.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { validatePhoto } from './validation-service.js';
import { cacheThumbnail, getCachedThumbnail } from '../utils/cache.js';

/**
 * Add a photo to the database
 * @param {File} file - Photo file
 * @returns {Promise<Object>} Created photo record
 */
export async function addPhoto(file) {
  // Validate the photo
  await validatePhoto(file);

  const photo = {
    filename: file.name,
    file_size: file.size,
    mime_type: file.type,
    width: null,
    height: null,
    taken_at: null,
    added_at: new Date().toISOString(),
    thumbnail_data: null
  };

  const id = await db.photos.add(photo);
  return { id, ...photo };
}

/**
 * Get a photo by ID
 * @param {number} id - Photo ID
 * @returns {Promise<Object>} Photo record
 */
export async function getPhoto(id) {
  const photo = await db.photos.get(id);
  if (!photo) {
    throw new NotFoundError(`Photo with ID ${id} not found`);
  }
  
  // Check cache for thumbnail
  if (!photo.thumbnail_data) {
    const cached = getCachedThumbnail(id);
    if (cached) {
      photo.thumbnail_data = cached;
    }
  }
  
  return photo;
}

/**
 * Get all photos in an album
 * @param {number} albumId - Album ID
 * @returns {Promise<Array>} List of photos
 */
export async function getAlbumPhotos(albumId) {
  const albumPhotos = await db.album_photos
    .where('album_id')
    .equals(albumId)
    .sortBy('display_order');
  
  const photos = await Promise.all(
    albumPhotos.map(ap => db.photos.get(ap.photo_id))
  );
  
  return photos.filter(p => p !== undefined);
}

/**
 * Add a photo to an album
 * @param {number} albumId - Album ID
 * @param {number} photoId - Photo ID
 * @returns {Promise<Object>} Album-photo association
 */
export async function addPhotoToAlbum(albumId, photoId) {
  // Verify album and photo exist
  const album = await db.albums.get(albumId);
  if (!album) {
    throw new NotFoundError(`Album with ID ${albumId} not found`);
  }
  
  const photo = await db.photos.get(photoId);
  if (!photo) {
    throw new NotFoundError(`Photo with ID ${photoId} not found`);
  }

  // Check if already associated
  const existing = await db.album_photos
    .where(['album_id', 'photo_id'])
    .equals([albumId, photoId])
    .first();
  
  if (existing) {
    return existing;
  }

  // Get max display_order for this album
  const maxOrder = await db.album_photos
    .where('album_id')
    .equals(albumId)
    .last();
  
  const displayOrder = maxOrder ? maxOrder.display_order + 1 : 0;

  const albumPhoto = {
    album_id: albumId,
    photo_id: photoId,
    added_at: new Date().toISOString(),
    display_order: displayOrder
  };

  const id = await db.album_photos.add(albumPhoto);
  return { id, ...albumPhoto };
}

/**
 * Remove a photo from an album
 * @param {number} albumId - Album ID
 * @param {number} photoId - Photo ID
 */
export async function removePhotoFromAlbum(albumId, photoId) {
  const deleted = await db.album_photos
    .where(['album_id', 'photo_id'])
    .equals([albumId, photoId])
    .delete();
  
  if (deleted === 0) {
    throw new NotFoundError('Photo not found in album');
  }
}

/**
 * Delete a photo and all its album associations
 * @param {number} id - Photo ID
 */
export async function deletePhoto(id) {
  const photo = await db.photos.get(id);
  if (!photo) {
    throw new NotFoundError(`Photo with ID ${id} not found`);
  }

  await db.transaction('rw', db.photos, db.album_photos, async () => {
    // Delete album-photo associations
    await db.album_photos.where('photo_id').equals(id).delete();
    // Delete photo
    await db.photos.delete(id);
  });
}

/**
 * Generate thumbnail for a photo
 * @param {number} photoId - Photo ID
 * @param {File} file - Photo file
 * @param {number} maxSize - Maximum thumbnail dimension (default: 200)
 * @returns {Promise<string>} Base64 encoded thumbnail data
 */
export async function generateThumbnail(photoId, file, maxSize = 200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = async () => {
        // Calculate thumbnail dimensions
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
        }
        
        // Create canvas and draw resized image
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to base64
        const thumbnailData = canvas.toDataURL('image/jpeg', 0.8);
        
        // Cache thumbnail
        cacheThumbnail(photoId, thumbnailData);
        
        // Update photo record with thumbnail and dimensions
        await db.photos.update(photoId, {
          thumbnail_data: thumbnailData,
          width: img.width,
          height: img.height
        });
        
        resolve(thumbnailData);
      };
      
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target.result;
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Update photo metadata
 * @param {number} id - Photo ID
 * @param {Object} metadata - Metadata to update
 */
export async function updatePhotoMetadata(id, metadata) {
  const photo = await db.photos.get(id);
  if (!photo) {
    throw new NotFoundError(`Photo with ID ${id} not found`);
  }

  await db.photos.update(id, metadata);
}

/**
 * Get orphaned photos (not in any album)
 * @returns {Promise<Array>} List of orphaned photos
 */
export async function getOrphanedPhotos() {
  const allPhotos = await db.photos.toArray();
  const photosInAlbums = await db.album_photos.toArray();
  const photoIdsInAlbums = new Set(photosInAlbums.map(ap => ap.photo_id));
  
  return allPhotos.filter(photo => !photoIdsInAlbums.has(photo.id));
}

/**
 * Reorder photos within an album
 * @param {number} albumId - Album ID
 * @param {Array<{photo_id: number, display_order: number}>} orders - New order
 */
export async function reorderPhotos(albumId, orders) {
  await db.transaction('rw', db.album_photos, async () => {
    for (const { photo_id, display_order } of orders) {
      const albumPhoto = await db.album_photos
        .where(['album_id', 'photo_id'])
        .equals([albumId, photo_id])
        .first();
      
      if (albumPhoto) {
        await db.album_photos.update(albumPhoto.id, { display_order });
      }
    }
  });
}

// Made with Bob
