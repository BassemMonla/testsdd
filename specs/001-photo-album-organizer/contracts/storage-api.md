# Storage API Contract: Photo Album Organizer

**Date**: 2026-05-04  
**Feature**: Photo Album Organizer  
**Phase**: 1 - Design & Contracts

## Overview

This document defines the storage API contract for the Photo Album Organizer. The API provides a clean interface for managing albums, photos, and their relationships using SQLite as the underlying storage mechanism.

## Database Schema

### Complete SQL Schema

```sql
-- Schema version tracking
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY
);

INSERT INTO schema_version (version) VALUES (1);

-- Albums table
CREATE TABLE IF NOT EXISTS albums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK(length(name) > 0 AND length(name) <= 100),
  created_at INTEGER NOT NULL,
  display_order INTEGER NOT NULL,
  date_group TEXT NOT NULL CHECK(date_group IN ('Today', 'This Week', 'This Month', 'Earlier')),
  version INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_albums_date_group ON albums(date_group);
CREATE INDEX idx_albums_display_order ON albums(display_order);
CREATE INDEX idx_albums_created_at ON albums(created_at DESC);

-- Photos table
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_path TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL CHECK(length(file_name) > 0 AND length(file_name) <= 255),
  file_size INTEGER NOT NULL CHECK(file_size > 0 AND file_size <= 10485760),
  width INTEGER CHECK(width IS NULL OR (width > 0 AND width <= 10000)),
  height INTEGER CHECK(height IS NULL OR (height > 0 AND height <= 10000)),
  added_at INTEGER NOT NULL,
  thumbnail_data TEXT
);

CREATE UNIQUE INDEX idx_photos_file_path ON photos(file_path);
CREATE INDEX idx_photos_added_at ON photos(added_at DESC);

-- Album-Photo junction table
CREATE TABLE IF NOT EXISTS album_photos (
  album_id INTEGER NOT NULL,
  photo_id INTEGER NOT NULL,
  display_order INTEGER NOT NULL CHECK(display_order >= 0),
  PRIMARY KEY (album_id, photo_id),
  FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
  FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE
);

CREATE INDEX idx_album_photos_album ON album_photos(album_id);
CREATE INDEX idx_album_photos_photo ON album_photos(photo_id);
CREATE INDEX idx_album_photos_order ON album_photos(album_id, display_order);
```

## API Interface

### Album Operations

#### `createAlbum(name: string): Promise<Album>`

Creates a new album.

**Parameters**:
- `name` (string): Album name (1-100 characters)

**Returns**: Promise<Album>
```typescript
interface Album {
  id: number;
  name: string;
  created_at: number;  // Unix timestamp
  display_order: number;
  date_group: 'Today' | 'This Week' | 'This Month' | 'Earlier';
  version: number;
}
```

**Errors**:
- `ValidationError`: Name is empty or > 100 characters
- `DatabaseError`: Database operation failed

**Example**:
```javascript
const album = await createAlbum('Summer Vacation 2026');
// Returns: { id: 1, name: 'Summer Vacation 2026', created_at: 1714838400, ... }
```

---

#### `getAlbums(options?: GetAlbumsOptions): Promise<Album[]>`

Retrieves albums with optional filtering and pagination.

**Parameters**:
```typescript
interface GetAlbumsOptions {
  dateGroup?: 'Today' | 'This Week' | 'This Month' | 'Earlier';
  limit?: number;      // Default: 20
  offset?: number;     // Default: 0
  includePhotoCount?: boolean;  // Default: false
}
```

**Returns**: Promise<Album[]>

**Example**:
```javascript
// Get first 20 albums from "Today"
const albums = await getAlbums({ 
  dateGroup: 'Today', 
  limit: 20, 
  offset: 0 
});

// Get albums with photo counts
const albumsWithCounts = await getAlbums({ 
  includePhotoCount: true 
});
// Returns: [{ ...album, photo_count: 15 }, ...]
```

---

#### `getAlbum(id: number): Promise<Album | null>`

Retrieves a single album by ID.

**Parameters**:
- `id` (number): Album ID

**Returns**: Promise<Album | null> (null if not found)

**Example**:
```javascript
const album = await getAlbum(1);
```

---

#### `updateAlbum(id: number, updates: AlbumUpdates): Promise<Album>`

Updates an album with optimistic concurrency control.

**Parameters**:
```typescript
interface AlbumUpdates {
  name?: string;
  display_order?: number;
  version: number;  // Current version (for concurrency control)
}
```

**Returns**: Promise<Album>

**Errors**:
- `ConcurrencyError`: Version mismatch (album was modified elsewhere)
- `NotFoundError`: Album doesn't exist
- `ValidationError`: Invalid update data

**Example**:
```javascript
try {
  const updated = await updateAlbum(1, { 
    name: 'New Name', 
    version: 0 
  });
} catch (error) {
  if (error instanceof ConcurrencyError) {
    // Handle conflict - reload and retry
  }
}
```

---

#### `deleteAlbum(id: number): Promise<void>`

Deletes an album and all its photo associations.

**Parameters**:
- `id` (number): Album ID

**Returns**: Promise<void>

**Side Effects**:
- Removes all album_photos entries for this album
- Photos themselves are NOT deleted

**Example**:
```javascript
await deleteAlbum(1);
```

---

#### `reorderAlbums(dateGroup: string, albumOrders: AlbumOrder[]): Promise<void>`

Reorders albums within a date group (for drag-drop).

**Parameters**:
```typescript
interface AlbumOrder {
  id: number;
  display_order: number;
}
```

**Returns**: Promise<void>

**Example**:
```javascript
await reorderAlbums('Today', [
  { id: 3, display_order: 0 },
  { id: 1, display_order: 1 },
  { id: 2, display_order: 2 }
]);
```

---

### Photo Operations

#### `addPhoto(file: File): Promise<Photo>`

Adds a photo to the system (not yet in any album).

**Parameters**:
- `file` (File): Photo file object

**Returns**: Promise<Photo>
```typescript
interface Photo {
  id: number;
  file_path: string;
  file_name: string;
  file_size: number;
  width: number | null;
  height: number | null;
  added_at: number;
  thumbnail_data: string | null;
}
```

**Errors**:
- `ValidationError`: Invalid file type or size > 10MB
- `DuplicateError`: Photo already exists (same file_path)

**Example**:
```javascript
const photo = await addPhoto(fileInput.files[0]);
```

---

#### `getPhoto(id: number): Promise<Photo | null>`

Retrieves a single photo by ID.

**Parameters**:
- `id` (number): Photo ID

**Returns**: Promise<Photo | null>

**Example**:
```javascript
const photo = await getPhoto(1);
```

---

#### `deletePhoto(id: number): Promise<void>`

Deletes a photo and all its album associations.

**Parameters**:
- `id` (number): Photo ID

**Returns**: Promise<void>

**Side Effects**:
- Removes all album_photos entries for this photo
- Photo file itself is NOT deleted from filesystem

**Example**:
```javascript
await deletePhoto(1);
```

---

#### `generateThumbnail(photoId: number): Promise<string>`

Generates and stores a thumbnail for a photo.

**Parameters**:
- `photoId` (number): Photo ID

**Returns**: Promise<string> (data URL of thumbnail)

**Side Effects**:
- Updates photo.thumbnail_data in database

**Example**:
```javascript
const thumbnailUrl = await generateThumbnail(1);
// Returns: "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
```

---

### Album-Photo Association Operations

#### `addPhotoToAlbum(albumId: number, photoId: number): Promise<void>`

Adds an existing photo to an album.

**Parameters**:
- `albumId` (number): Album ID
- `photoId` (number): Photo ID

**Returns**: Promise<void>

**Errors**:
- `NotFoundError`: Album or photo doesn't exist
- `DuplicateError`: Photo already in album

**Example**:
```javascript
await addPhotoToAlbum(1, 5);
```

---

#### `removePhotoFromAlbum(albumId: number, photoId: number): Promise<void>`

Removes a photo from an album.

**Parameters**:
- `albumId` (number): Album ID
- `photoId` (number): Photo ID

**Returns**: Promise<void>

**Side Effects**:
- Photo remains in database, just removed from this album

**Example**:
```javascript
await removePhotoFromAlbum(1, 5);
```

---

#### `getAlbumPhotos(albumId: number, options?: PaginationOptions): Promise<Photo[]>`

Retrieves photos in an album.

**Parameters**:
```typescript
interface PaginationOptions {
  limit?: number;   // Default: 100
  offset?: number;  // Default: 0
}
```

**Returns**: Promise<Photo[]> (ordered by display_order)

**Example**:
```javascript
const photos = await getAlbumPhotos(1, { limit: 20, offset: 0 });
```

---

#### `reorderPhotosInAlbum(albumId: number, photoOrders: PhotoOrder[]): Promise<void>`

Reorders photos within an album.

**Parameters**:
```typescript
interface PhotoOrder {
  photo_id: number;
  display_order: number;
}
```

**Returns**: Promise<void>

**Example**:
```javascript
await reorderPhotosInAlbum(1, [
  { photo_id: 5, display_order: 0 },
  { photo_id: 3, display_order: 1 },
  { photo_id: 7, display_order: 2 }
]);
```

---

### Utility Operations

#### `searchAlbums(query: string): Promise<Album[]>`

Searches albums by name.

**Parameters**:
- `query` (string): Search term

**Returns**: Promise<Album[]>

**Example**:
```javascript
const results = await searchAlbums('vacation');
```

---

#### `getOrphanedPhotos(): Promise<Photo[]>`

Gets photos not in any album.

**Returns**: Promise<Photo[]>

**Example**:
```javascript
const orphans = await getOrphanedPhotos();
```

---

#### `getStorageStats(): Promise<StorageStats>`

Gets storage statistics.

**Returns**: Promise<StorageStats>
```typescript
interface StorageStats {
  total_albums: number;
  total_photos: number;
  total_size_bytes: number;
  database_size_bytes: number;
}
```

**Example**:
```javascript
const stats = await getStorageStats();
// Returns: { total_albums: 50, total_photos: 1200, ... }
```

---

#### `exportDatabase(): Promise<Uint8Array>`

Exports the entire database as a binary blob.

**Returns**: Promise<Uint8Array>

**Use Case**: Backup, cloud sync

**Example**:
```javascript
const dbBlob = await exportDatabase();
const blob = new Blob([dbBlob], { type: 'application/x-sqlite3' });
// Save or upload blob
```

---

#### `importDatabase(data: Uint8Array): Promise<void>`

Imports a database from binary data.

**Parameters**:
- `data` (Uint8Array): Database binary data

**Returns**: Promise<void>

**Side Effects**:
- Replaces current database entirely

**Example**:
```javascript
const fileData = await file.arrayBuffer();
await importDatabase(new Uint8Array(fileData));
```

---

## Error Handling

### Error Types

```typescript
class ValidationError extends Error {
  constructor(message: string, field?: string) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

class NotFoundError extends Error {
  constructor(resource: string, id: number) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
  }
}

class DuplicateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateError';
  }
}

class ConcurrencyError extends Error {
  constructor(message: string, currentVersion: number) {
    super(message);
    this.name = 'ConcurrencyError';
    this.currentVersion = currentVersion;
  }
}

class DatabaseError extends Error {
  constructor(message: string, originalError?: Error) {
    super(message);
    this.name = 'DatabaseError';
    this.originalError = originalError;
  }
}
```

### Error Handling Pattern

```javascript
try {
  await updateAlbum(1, { name: 'New Name', version: 0 });
} catch (error) {
  if (error instanceof ConcurrencyError) {
    // Reload album and show conflict resolution UI
    const current = await getAlbum(1);
    showConflictDialog(current);
  } else if (error instanceof ValidationError) {
    // Show validation error to user
    showError(`Invalid ${error.field}: ${error.message}`);
  } else if (error instanceof NotFoundError) {
    // Handle missing resource
    showError('Album not found');
  } else {
    // Generic error handling
    showError('An unexpected error occurred');
    console.error(error);
  }
}
```

## Transaction Support

### `transaction(callback: (tx: Transaction) => Promise<void>): Promise<void>`

Executes multiple operations in a transaction.

**Parameters**:
- `callback` (function): Async function receiving transaction object

**Returns**: Promise<void>

**Behavior**:
- All operations succeed or all fail (atomic)
- Automatic rollback on error
- Automatic commit on success

**Example**:
```javascript
await transaction(async (tx) => {
  const album = await tx.createAlbum('New Album');
  await tx.addPhotoToAlbum(album.id, photoId1);
  await tx.addPhotoToAlbum(album.id, photoId2);
  // All or nothing - if any operation fails, entire transaction rolls back
});
```

## Performance Considerations

### Prepared Statements

All repeated queries use prepared statements:

```javascript
// Internally cached
const stmt = db.prepare('SELECT * FROM albums WHERE id = ?');
const result = stmt.getAsObject([albumId]);
stmt.free();  // Cleanup when done
```

### Batch Operations

For bulk operations, use transactions:

```javascript
await transaction(async (tx) => {
  for (const photo of photos) {
    await tx.addPhotoToAlbum(albumId, photo.id);
  }
});
```

### Query Optimization

- All foreign key columns are indexed
- Display order columns are indexed
- Date-based queries use indexed created_at
- Pagination prevents loading large result sets

## Testing Contract

### Unit Tests

```javascript
describe('Album Operations', () => {
  test('createAlbum creates album with correct date group', async () => {
    const album = await createAlbum('Test Album');
    expect(album.date_group).toBe('Today');
  });
  
  test('updateAlbum detects version conflicts', async () => {
    const album = await createAlbum('Test');
    await expect(
      updateAlbum(album.id, { name: 'New', version: 999 })
    ).rejects.toThrow(ConcurrencyError);
  });
});
```

### Integration Tests

```javascript
describe('Album-Photo Integration', () => {
  test('deleting album removes associations but keeps photos', async () => {
    const album = await createAlbum('Test');
    const photo = await addPhoto(testFile);
    await addPhotoToAlbum(album.id, photo.id);
    
    await deleteAlbum(album.id);
    
    const retrievedPhoto = await getPhoto(photo.id);
    expect(retrievedPhoto).not.toBeNull();
  });
});
```

## Summary

The Storage API provides:
- ✅ Complete CRUD operations for albums and photos
- ✅ Many-to-many relationship management
- ✅ Optimistic concurrency control
- ✅ Transaction support
- ✅ Error handling with specific error types
- ✅ Performance optimizations (indexes, prepared statements)
- ✅ Export/import for backup and sync
- ✅ Comprehensive test coverage

**Ready for implementation**