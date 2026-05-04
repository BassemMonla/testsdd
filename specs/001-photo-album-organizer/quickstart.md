# Quickstart Guide: Photo Album Organizer

**Date**: 2026-05-04  
**Feature**: Photo Album Organizer  
**Phase**: 1 - Design & Contracts

## Overview

This guide provides step-by-step instructions for setting up, developing, and using the Photo Album Organizer application.

## Prerequisites

- **Node.js**: 18.x or higher
- **npm**: 9.x or higher
- **Modern Browser**: Chrome 90+, Firefox 88+, Safari 14+, or Edge 90+
- **Operating System**: Windows, macOS, or Linux

## Installation

### 1. Clone or Initialize Project

```bash
# If starting fresh
mkdir photo-album-organizer
cd photo-album-organizer
npm init -y
```

### 2. Install Dependencies

```bash
# Core dependencies
npm install vite@^5.0.0 sql.js@^1.10.0

# Development dependencies
npm install --save-dev \
  vitest@^1.0.0 \
  @vitest/ui@^1.0.0 \
  playwright@^1.40.0 \
  @playwright/test@^1.40.0
```

### 3. Configure Vite

Create `vite.config.js`:

```javascript
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: true
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: true
  },
  optimizeDeps: {
    exclude: ['sql.js']
  },
  resolve: {
    alias: {
      '@': '/src'
    }
  }
});
```

### 4. Configure Package.json Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

### 5. Create Project Structure

```bash
# Create directories
mkdir -p src/{db,services,ui,utils,styles}
mkdir -p tests/{unit,e2e}
mkdir -p public

# Create entry files
touch index.html
touch src/main.js
touch src/styles/main.css
```

### 6. Setup index.html

Create `index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Photo Album Organizer</title>
  <link rel="stylesheet" href="/src/styles/main.css">
</head>
<body>
  <div id="app">
    <header>
      <h1>Photo Album Organizer</h1>
      <button id="create-album-btn">Create Album</button>
    </header>
    
    <main id="main-content">
      <div id="album-list"></div>
    </main>
    
    <div id="modal-container"></div>
  </div>
  
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

### 7. Initialize Database

Create `src/db/init.js`:

```javascript
import initSqlJs from 'sql.js';

let db = null;

export async function initDatabase() {
  if (db) return db;
  
  const SQL = await initSqlJs({
    locateFile: file => `https://sql.js.org/dist/${file}`
  });
  
  // Try to load existing database from IndexedDB
  const savedDb = await loadDatabaseFromStorage();
  
  if (savedDb) {
    db = new SQL.Database(savedDb);
  } else {
    db = new SQL.Database();
    await createSchema();
  }
  
  return db;
}

async function createSchema() {
  // Schema from contracts/storage-api.md
  db.run(`
    CREATE TABLE IF NOT EXISTS albums (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      display_order INTEGER NOT NULL,
      date_group TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 0
    );
    
    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_path TEXT NOT NULL UNIQUE,
      file_name TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      width INTEGER,
      height INTEGER,
      added_at INTEGER NOT NULL,
      thumbnail_data TEXT
    );
    
    CREATE TABLE IF NOT EXISTS album_photos (
      album_id INTEGER NOT NULL,
      photo_id INTEGER NOT NULL,
      display_order INTEGER NOT NULL,
      PRIMARY KEY (album_id, photo_id),
      FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
      FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE
    );
  `);
  
  // Create indexes
  db.run(`
    CREATE INDEX idx_albums_date_group ON albums(date_group);
    CREATE INDEX idx_albums_display_order ON albums(display_order);
  `);
}

async function loadDatabaseFromStorage() {
  // Load from IndexedDB
  const idb = await openIndexedDB();
  return await idb.get('database', 'main');
}

export async function saveDatabaseToStorage() {
  const data = db.export();
  const idb = await openIndexedDB();
  await idb.put('database', data, 'main');
}

function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('PhotoAlbumDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('database')) {
        db.createObjectStore('database');
      }
    };
  });
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}
```

## Development Workflow

### Start Development Server

```bash
npm run dev
```

This will:
- Start Vite dev server on http://localhost:5173
- Enable hot module replacement (HMR)
- Open browser automatically

### Run Tests

```bash
# Run unit tests
npm test

# Run tests with UI
npm run test:ui

# Run E2E tests
npm run test:e2e

# Run E2E tests with UI
npm run test:e2e:ui
```

### Build for Production

```bash
npm run build
```

Output will be in `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Usage Guide

### Creating an Album

1. Click "Create Album" button
2. Enter album name in the dialog
3. Click "Create"
4. Album appears in the appropriate date group

### Adding Photos to Album

1. Click on an album to open it
2. Click "Add Photos" button
3. Select one or more photos from file picker
4. Photos appear as tiles in the album

### Viewing Photos

1. Click on any photo tile
2. Photo opens in full-size modal
3. Use arrow keys or buttons to navigate
4. Press ESC or click outside to close

### Reordering Albums

1. Click and hold on an album card
2. Drag to desired position
3. Release to drop
4. Order is saved automatically

### Deleting Albums

1. Click the "..." menu on album card
2. Select "Delete Album"
3. Confirm deletion
4. Album is removed (photos remain in system)

## File Structure Reference

```
photo-album-organizer/
├── index.html              # Main HTML entry point
├── package.json            # Dependencies and scripts
├── vite.config.js          # Vite configuration
│
├── src/
│   ├── main.js             # Application entry point
│   │
│   ├── db/
│   │   ├── init.js         # Database initialization
│   │   ├── schema.js       # Schema definitions
│   │   └── operations.js   # CRUD operations
│   │
│   ├── services/
│   │   ├── album-service.js      # Album business logic
│   │   ├── photo-service.js      # Photo business logic
│   │   ├── storage-service.js    # File system access
│   │   ├── sync-service.js       # Auto-save logic
│   │   └── validation-service.js # File validation
│   │
│   ├── ui/
│   │   ├── album-list.js         # Album list component
│   │   ├── photo-grid.js         # Photo grid component
│   │   ├── photo-modal.js        # Photo viewer modal
│   │   ├── drag-drop.js          # Drag-drop handler
│   │   └── date-groups.js        # Date grouping UI
│   │
│   ├── utils/
│   │   ├── date-utils.js         # Date utilities
│   │   ├── file-utils.js         # File utilities
│   │   ├── lazy-load.js          # Lazy loading
│   │   └── pagination.js         # Pagination
│   │
│   └── styles/
│       ├── main.css              # Global styles
│       ├── albums.css            # Album styles
│       ├── photos.css            # Photo styles
│       └── modal.css             # Modal styles
│
├── tests/
│   ├── unit/                     # Unit tests
│   └── e2e/                      # E2E tests
│
└── public/                       # Static assets
```

## Common Tasks

### Add a New Service

1. Create file in `src/services/`
2. Export functions following the pattern:

```javascript
// src/services/example-service.js
import { getDatabase } from '../db/init.js';

export async function doSomething(param) {
  const db = getDatabase();
  // Implementation
}
```

3. Import and use in UI components

### Add a New UI Component

1. Create file in `src/ui/`
2. Export render function:

```javascript
// src/ui/example-component.js
export function renderExample(container, data) {
  container.innerHTML = `
    <div class="example">
      ${data.map(item => `<div>${item}</div>`).join('')}
    </div>
  `;
  
  // Add event listeners
  container.querySelector('.example').addEventListener('click', handleClick);
}

function handleClick(e) {
  // Handle interaction
}
```

3. Call from main.js or other components

### Add Styles

1. Create CSS file in `src/styles/`
2. Import in main.css:

```css
/* src/styles/main.css */
@import './albums.css';
@import './photos.css';
@import './modal.css';
@import './new-styles.css';
```

### Debug Database

```javascript
// In browser console
import { getDatabase } from '/src/db/init.js';
const db = getDatabase();

// Run queries
const result = db.exec('SELECT * FROM albums');
console.table(result[0].values);
```

## Troubleshooting

### Database Not Persisting

**Problem**: Changes lost on page refresh

**Solution**: Check IndexedDB is enabled in browser settings

```javascript
// Verify IndexedDB works
const test = indexedDB.open('test');
test.onsuccess = () => console.log('IndexedDB available');
test.onerror = () => console.error('IndexedDB blocked');
```

### Photos Not Loading

**Problem**: Photos don't appear in tiles

**Solution**: Check File System Access API permissions

```javascript
// Request permissions again
const dirHandle = await window.showDirectoryPicker();
// Store handle for future use
```

### Slow Performance

**Problem**: App is slow with many photos

**Solution**: 
1. Check lazy loading is working (Intersection Observer)
2. Verify pagination is active (20 albums per page)
3. Check thumbnail generation is cached

```javascript
// Monitor performance
performance.mark('start');
await loadAlbums();
performance.mark('end');
performance.measure('loadAlbums', 'start', 'end');
console.log(performance.getEntriesByName('loadAlbums'));
```

### Build Errors

**Problem**: `npm run build` fails

**Solution**:
1. Clear node_modules: `rm -rf node_modules && npm install`
2. Clear Vite cache: `rm -rf node_modules/.vite`
3. Check for syntax errors in source files

## Performance Tips

1. **Lazy Load Images**: Use Intersection Observer for off-screen images
2. **Paginate Albums**: Load 20 albums at a time
3. **Cache Thumbnails**: Generate once, store in database
4. **Debounce Auto-Save**: Wait 5 seconds before saving
5. **Use Prepared Statements**: For repeated database queries

## Security Considerations

1. **Validate File Types**: Check MIME type and magic numbers
2. **Enforce Size Limits**: Max 10MB per photo
3. **Sanitize User Input**: Escape album names in HTML
4. **Use CSP Headers**: Content Security Policy in production
5. **HTTPS Only**: Serve over HTTPS in production

## Next Steps

1. ✅ Setup complete
2. ⏳ Implement core services (album-service.js, photo-service.js)
3. ⏳ Build UI components (album-list.js, photo-grid.js)
4. ⏳ Add drag-and-drop functionality
5. ⏳ Implement auto-save and recovery
6. ⏳ Write tests
7. ⏳ Deploy to production

## Additional Resources

- [Vite Documentation](https://vitejs.dev/)
- [sql.js Documentation](https://sql.js.org/)
- [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API)
- [Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)
- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)

## Support

For issues or questions:
1. Check this quickstart guide
2. Review [data-model.md](./data-model.md) for database schema
3. Review [contracts/storage-api.md](./contracts/storage-api.md) for API reference
4. Check [research.md](./research.md) for technical decisions

**Ready to start development!**