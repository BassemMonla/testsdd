# Data Model: Photo Album Organizer

**Date**: 2026-05-04  
**Feature**: Photo Album Organizer  
**Phase**: 1 - Design & Contracts

## Overview

This document defines the data model for the Photo Album Organizer application. The model uses SQLite for metadata storage with a normalized relational schema supporting many-to-many relationships between albums and photos.

## Entity Relationship Diagram

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│     Album       │         │   AlbumPhoto     │         │     Photo       │
├─────────────────┤         ├──────────────────┤         ├─────────────────┤
│ id (PK)         │────────<│ album_id (FK)    │>────────│ id (PK)         │
│ name            │         │ photo_id (FK)    │         │ file_path       │
│ created_at      │         │ display_order    │         │ file_name       │
│ display_order   │         └──────────────────┘         │ file_size       │
│ date_group      │                                      │ width           │
│ version         │                                      │ height          │
└─────────────────┘                                      │ added_at        │
                                                         │ thumbnail_data  │
                                                         └─────────────────┘
```

## Entities

### Album

Represents a photo album created by the user.

**Fields**:
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT): Unique album identifier
- `name` (TEXT, NOT NULL): User-defined album name
- `created_at` (INTEGER, NOT NULL): Unix timestamp of creation
- `display_order` (INTEGER, NOT NULL): Position in album list (for drag-drop)
- `date_group` (TEXT, NOT NULL): Computed date group ("Today", "This Week", "This Month", "Earlier")
- `version` (INTEGER, NOT NULL, DEFAULT 0): Optimistic concurrency control version

**Constraints**:
- Name must not be empty (enforced in application layer)
- Display order must be unique within date group
- Date group must be one of: "Today", "This Week", "This Month", "Earlier"

**Indexes**:
```sql
CREATE INDEX idx_albums_date_group ON albums(date_group);
CREATE INDEX idx_albums_display_order ON albums(display_order);
CREATE INDEX idx_albums_created_at ON albums(created_at DESC);
```

**Validation Rules**:
- Name: 1-100 characters
- Display order: Non-negative integer
- Version: Incremented on each update for conflict detection

**State Transitions**:
```
[Created] → [Active] → [Deleted]
    ↓          ↓
    └──────────┴─→ [Modified] (version++)
```

### Photo

Represents a photo file with metadata.

**Fields**:
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT): Unique photo identifier
- `file_path` (TEXT, NOT NULL, UNIQUE): Absolute path to photo file
- `file_name` (TEXT, NOT NULL): Original filename
- `file_size` (INTEGER, NOT NULL): File size in bytes
- `width` (INTEGER): Image width in pixels (NULL if not yet loaded)
- `height` (INTEGER): Image height in pixels (NULL if not yet loaded)
- `added_at` (INTEGER, NOT NULL): Unix timestamp when added to system
- `thumbnail_data` (TEXT): Base64-encoded thumbnail data URL (NULL until generated)

**Constraints**:
- File path must be unique (one photo can't be added twice)
- File size must be ≤ 10MB (10,485,760 bytes)
- Supported formats: JPEG, PNG, GIF, WebP

**Indexes**:
```sql
CREATE UNIQUE INDEX idx_photos_file_path ON photos(file_path);
CREATE INDEX idx_photos_added_at ON photos(added_at DESC);
```

**Validation Rules**:
- File path: Must be valid absolute path
- File name: 1-255 characters
- File size: 1 byte to 10MB
- Dimensions: 1x1 to 10000x10000 pixels

**Lifecycle**:
```
[Added] → [Thumbnail Generated] → [In Albums] → [Removed from All Albums] → [Deleted]
```

### AlbumPhoto (Junction Table)

Represents the many-to-many relationship between albums and photos.

**Fields**:
- `album_id` (INTEGER, NOT NULL, FOREIGN KEY → albums.id): Reference to album
- `photo_id` (INTEGER, NOT NULL, FOREIGN KEY → photos.id): Reference to photo
- `display_order` (INTEGER, NOT NULL): Position of photo within album

**Constraints**:
- Composite primary key: (album_id, photo_id)
- Foreign key cascade: DELETE CASCADE on both album_id and photo_id
- Display order must be unique within an album

**Indexes**:
```sql
CREATE INDEX idx_album_photos_album ON album_photos(album_id);
CREATE INDEX idx_album_photos_photo ON album_photos(photo_id);
CREATE INDEX idx_album_photos_order ON album_photos(album_id, display_order);
```

**Validation Rules**:
- Display order: Non-negative integer
- No duplicate (album_id, photo_id) pairs

## Relationships

### Album ↔ Photo (Many-to-Many)

- One album can contain many photos
- One photo can belong to many albums
- Junction table `album_photos` manages the relationship
- Display order is specific to each album-photo pairing

**Cardinality**:
- Album: 0 to 500 photos (soft limit, enforced in application)
- Photo: 0 to N albums (no limit)

**Cascade Behavior**:
- Delete album → Remove all album_photos entries (photos remain)
- Delete photo → Remove all album_photos entries (albums remain)
- Remove photo from album → Delete specific album_photos entry

## Date Grouping Logic

Albums are grouped by creation date into four categories:

```javascript
function computeDateGroup(createdAt) {
  const now = Date.now();
  const diff = now - createdAt;
  
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const ONE_WEEK = 7 * ONE_DAY;
  const ONE_MONTH = 30 * ONE_DAY;
  
  if (diff < ONE_DAY) return "Today";
  if (diff < ONE_WEEK) return "This Week";
  if (diff < ONE_MONTH) return "This Month";
  return "Earlier";
}
```

**Storage**: Date group is denormalized (stored in albums table) for query performance. Updated when album is created or when date boundaries are crossed (handled by periodic background task).

## Display Order Management

### Album Display Order

Albums are ordered within their date group:

```sql
-- Get albums in display order
SELECT * FROM albums 
WHERE date_group = 'Today' 
ORDER BY display_order ASC;

-- Reorder album (drag-drop)
UPDATE albums 
SET display_order = ? 
WHERE id = ?;

-- Compact display orders (remove gaps)
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY display_order) - 1 AS new_order
  FROM albums
  WHERE date_group = ?
)
UPDATE albums
SET display_order = (SELECT new_order FROM ordered WHERE ordered.id = albums.id)
WHERE date_group = ?;
```

### Photo Display Order

Photos are ordered within each album:

```sql
-- Get photos in album order
SELECT p.* FROM photos p
JOIN album_photos ap ON p.id = ap.photo_id
WHERE ap.album_id = ?
ORDER BY ap.display_order ASC;

-- Reorder photo within album
UPDATE album_photos
SET display_order = ?
WHERE album_id = ? AND photo_id = ?;
```

## Optimistic Concurrency Control

Albums use version numbers to detect concurrent modifications:

```sql
-- Update with version check
UPDATE albums 
SET name = ?, version = version + 1
WHERE id = ? AND version = ?;

-- Check affected rows
-- If 0 rows affected → conflict detected
```

**Conflict Resolution**:
1. Detect conflict (version mismatch)
2. Reload current album state
3. Show user both versions
4. Let user choose: keep theirs, use latest, or merge

## Data Integrity Rules

### Referential Integrity
- Foreign keys enforced by SQLite
- CASCADE DELETE for album_photos
- No orphaned photos (photos without albums are allowed)

### Business Rules
- Album names must be unique within a date group (enforced in application)
- Photo file paths must be unique globally
- Display orders must be contiguous (0, 1, 2, ...) within a group

### Data Validation
- All timestamps are Unix epoch (seconds since 1970-01-01)
- All text fields use UTF-8 encoding
- File sizes are in bytes
- Dimensions are in pixels

## Storage Estimates

### Per Album
- Metadata: ~200 bytes
- 100 photos: ~20KB (200 bytes × 100)
- Total: ~20KB per album

### Per Photo
- Metadata: ~300 bytes
- Thumbnail (200x200 JPEG): ~15KB
- Total: ~15KB per photo

### Scale Projections
- 100 albums: ~2MB
- 10,000 photos: ~150MB
- Total database: ~152MB (well within browser storage limits)

## Migration Strategy

### Initial Schema (v1)
```sql
-- Create tables in order (respecting foreign keys)
CREATE TABLE albums (...);
CREATE TABLE photos (...);
CREATE TABLE album_photos (...);

-- Create indexes
CREATE INDEX ...;
```

### Future Migrations
- Version tracked in separate `schema_version` table
- Migrations applied sequentially on app load
- Backward compatible (old data readable by new schema)

### Example Migration (v2 - add tags)
```sql
-- Add tags table
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

-- Add photo_tags junction
CREATE TABLE photo_tags (
  photo_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (photo_id, tag_id),
  FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- Update schema version
UPDATE schema_version SET version = 2;
```

## Query Patterns

### Common Queries

**Get paginated albums**:
```sql
SELECT * FROM albums
WHERE date_group = ?
ORDER BY display_order ASC
LIMIT ? OFFSET ?;
```

**Get album with photo count**:
```sql
SELECT a.*, COUNT(ap.photo_id) as photo_count
FROM albums a
LEFT JOIN album_photos ap ON a.id = ap.album_id
WHERE a.id = ?
GROUP BY a.id;
```

**Get photos not in any album**:
```sql
SELECT p.* FROM photos p
LEFT JOIN album_photos ap ON p.id = ap.photo_id
WHERE ap.photo_id IS NULL;
```

**Search albums by name**:
```sql
SELECT * FROM albums
WHERE name LIKE '%' || ? || '%'
ORDER BY created_at DESC;
```

### Performance Considerations
- All queries use indexes
- Pagination prevents loading large result sets
- Prepared statements for repeated queries
- Transactions for multi-statement operations

## Summary

The data model supports all functional requirements:
- ✅ Albums with names and dates
- ✅ Photos with metadata
- ✅ Many-to-many relationships
- ✅ Display ordering (drag-drop)
- ✅ Date grouping
- ✅ Optimistic concurrency
- ✅ Referential integrity
- ✅ Performance at scale

**Ready for contracts definition and implementation**