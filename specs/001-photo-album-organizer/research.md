# Research: Photo Album Organizer Technical Decisions

**Date**: 2026-05-04  
**Feature**: Photo Album Organizer  
**Phase**: 0 - Technical Research

## Overview

This document captures technical research and decisions for implementing a vanilla JavaScript photo album organizer with Vite, SQLite, and minimal dependencies.

## 1. SQLite in Browser

### Decision
Use **sql.js** (SQLite compiled to WebAssembly)

### Rationale
- Full SQLite support in browser without server
- WASM-based for near-native performance
- Supports complex queries, transactions, foreign keys
- 500KB gzipped (acceptable for local-first app)
- Mature library with active maintenance
- Can export/import database files for backup

### Alternatives Considered
- **IndexedDB directly**: Rejected - No SQL support, complex API for relationships
- **Dexie.js**: Rejected - Adds abstraction layer, still no SQL
- **LocalStorage**: Rejected - 5-10MB limit, no structured queries
- **PouchDB**: Rejected - Designed for sync, overkill for local-only

### Implementation Notes
```javascript
// Initialize sql.js
import initSqlJs from 'sql.js';
const SQL = await initSqlJs({
  locateFile: file => `/sql-wasm.wasm`
});
const db = new SQL.Database();
```

## 2. File System Access

### Decision
Use **File System Access API** with **File API fallback**

### Rationale
- File System Access API provides persistent file handles
- Users can grant directory access once, app remembers
- Photos stay in original location (non-destructive)
- File API fallback ensures broad browser support
- No file upload needed - just metadata storage

### Alternatives Considered
- **File API only**: Rejected - Requires re-selection each session
- **Upload to IndexedDB**: Rejected - Duplicates photos, storage limits
- **Electron**: Rejected - Requirement is web-based

### Implementation Notes
```javascript
// Request directory access
const dirHandle = await window.showDirectoryPicker();
// Store handle in IndexedDB for persistence
await idb.put('fileHandles', dirHandle, 'photoDirectory');
```

### Browser Support
- Chrome/Edge 86+: Full support
- Firefox/Safari: File API fallback (re-select on load)

## 3. Drag-and-Drop Implementation

### Decision
Use **Native HTML5 Drag and Drop API**

### Rationale
- Zero dependencies
- Built-in browser support
- Sufficient for album reordering use case
- Touch events can be added separately if needed
- Performance is excellent for <100 items

### Alternatives Considered
- **SortableJS**: Rejected - Adds 20KB, unnecessary for simple reordering
- **React DnD**: Rejected - Requires React
- **Custom pointer events**: Rejected - More complex, reinvents wheel

### Implementation Notes
```javascript
// Draggable album
element.draggable = true;
element.addEventListener('dragstart', e => {
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', albumId);
});

// Drop zone
element.addEventListener('drop', e => {
  e.preventDefault();
  const albumId = e.dataTransfer.getData('text/plain');
  // Update display_order in database
});
```

## 4. Image Thumbnail Generation

### Decision
Use **Canvas API** for client-side thumbnail generation

### Rationale
- No server required
- Instant thumbnail creation
- Control over quality/size tradeoffs
- Store thumbnails as data URLs in IndexedDB
- Lazy generate on first view, cache thereafter

### Alternatives Considered
- **Server-side**: Rejected - No server in architecture
- **CSS object-fit**: Rejected - Still loads full image
- **WebP conversion**: Rejected - Adds complexity, not all browsers

### Implementation Notes
```javascript
function generateThumbnail(file, maxWidth = 200) {
  return new Promise((resolve) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    img.onload = () => {
      const scale = maxWidth / img.width;
      canvas.width = maxWidth;
      canvas.height = img.height * scale;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    
    img.src = URL.createObjectURL(file);
  });
}
```

### Performance
- 200x200 thumbnail: ~5-10ms generation
- Store in IndexedDB: ~2-5ms
- Total: <15ms per photo (acceptable)

## 5. Auto-Save Implementation

### Decision
Use **debounced setTimeout** with **optimistic concurrency**

### Rationale
- Simple, no dependencies
- 5-second debounce balances responsiveness and performance
- Optimistic concurrency via version numbers prevents conflicts
- localStorage for last-save timestamp enables recovery

### Alternatives Considered
- **Immediate save**: Rejected - Too many DB writes, poor performance
- **Manual save only**: Rejected - Violates spec requirement
- **Service Worker**: Rejected - Overkill for simple auto-save

### Implementation Notes
```javascript
let saveTimeout;
let currentVersion = 0;

function scheduleSave(data) {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    const newVersion = currentVersion + 1;
    await db.run('UPDATE albums SET ..., version = ? WHERE version = ?', 
                 [newVersion, currentVersion]);
    currentVersion = newVersion;
    localStorage.setItem('lastSave', Date.now());
  }, 5000);
}
```

### Conflict Detection
```javascript
// On load, check for unsaved changes
const lastSave = localStorage.getItem('lastSave');
const lastClose = localStorage.getItem('lastClose');
if (!lastClose || lastClose < lastSave) {
  // Potential unsaved changes - show recovery UI
}
```

## 6. Lazy Loading Strategy

### Decision
Use **Intersection Observer API** with **pagination**

### Rationale
- Native browser API, zero dependencies
- Excellent performance (hardware-accelerated)
- Load albums in batches of 20
- Load photo thumbnails as they enter viewport
- Unload off-screen images to manage memory

### Alternatives Considered
- **Scroll event listener**: Rejected - Poor performance, requires throttling
- **Virtual scrolling library**: Rejected - Adds complexity and dependencies
- **Load all upfront**: Rejected - Violates performance requirements

### Implementation Notes
```javascript
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const img = entry.target;
      img.src = img.dataset.src; // Load actual image
      observer.unobserve(img);
    }
  });
}, {
  rootMargin: '50px' // Start loading 50px before visible
});

// Observe all thumbnail placeholders
document.querySelectorAll('img[data-src]').forEach(img => {
  observer.observe(img);
});
```

### Pagination
```javascript
let currentPage = 0;
const PAGE_SIZE = 20;

async function loadNextPage() {
  const albums = await db.exec(
    'SELECT * FROM albums ORDER BY display_order LIMIT ? OFFSET ?',
    [PAGE_SIZE, currentPage * PAGE_SIZE]
  );
  currentPage++;
  renderAlbums(albums);
}
```

## 7. File Validation & Security

### Decision
Implement **client-side validation** with **MIME type checking** and **magic number verification**

### Rationale
- Validates file types before processing
- Checks both extension and actual file content
- 10MB size limit enforced
- Prevents malicious file execution
- No server-side scanning available (client-only app)

### Implementation Notes
```javascript
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

async function validatePhoto(file) {
  // Check size
  if (file.size > MAX_SIZE) {
    throw new Error('File too large (max 10MB)');
  }
  
  // Check MIME type
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Invalid file type');
  }
  
  // Verify magic numbers (first bytes)
  const buffer = await file.slice(0, 4).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const isValid = verifyMagicNumbers(bytes, file.type);
  
  if (!isValid) {
    throw new Error('File content does not match extension');
  }
  
  return true;
}

function verifyMagicNumbers(bytes, mimeType) {
  const signatures = {
    'image/jpeg': [[0xFF, 0xD8, 0xFF]],
    'image/png': [[0x89, 0x50, 0x4E, 0x47]],
    'image/gif': [[0x47, 0x49, 0x46, 0x38]],
    'image/webp': [[0x52, 0x49, 0x46, 0x46]]
  };
  
  const sigs = signatures[mimeType];
  return sigs.some(sig => 
    sig.every((byte, i) => bytes[i] === byte)
  );
}
```

### Limitations
- No virus scanning (would require server)
- Relies on browser's built-in protections
- User must trust their own photo sources

## 8. Performance Optimization

### Decisions Summary

| Aspect | Strategy | Target |
|--------|----------|--------|
| Initial Load | Code splitting, lazy imports | <3s |
| Album Rendering | Pagination (20/page) | <2s for 100 albums |
| Photo Tiles | Lazy loading + thumbnails | <2s for 100 photos |
| Drag-Drop | RequestAnimationFrame | <500ms response |
| Auto-Save | Debounced (5s) | <500ms save time |
| Database Queries | Indexed columns, prepared statements | <50ms per query |

### Implementation Notes
```javascript
// Code splitting
const PhotoModal = () => import('./ui/photo-modal.js');

// Prepared statements
const stmt = db.prepare('SELECT * FROM albums WHERE id = ?');
const result = stmt.getAsObject([albumId]);
stmt.free();

// RequestAnimationFrame for smooth drag
function updateDragPosition(e) {
  requestAnimationFrame(() => {
    element.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });
}
```

## 9. Browser Compatibility

### Minimum Requirements
- Chrome/Edge 90+ (File System Access API)
- Firefox 88+ (File API fallback)
- Safari 14+ (File API fallback)

### Feature Detection
```javascript
const hasFileSystemAccess = 'showDirectoryPicker' in window;
const hasIntersectionObserver = 'IntersectionObserver' in window;
const hasWebAssembly = typeof WebAssembly !== 'undefined';

if (!hasWebAssembly) {
  showError('Browser does not support WebAssembly');
}
```

### Polyfills
None required - all features have native support in target browsers

## 10. Testing Strategy

### Unit Tests (Vitest)
- Service layer functions
- Utility functions (date formatting, file validation)
- Database operations (mocked sql.js)

### E2E Tests (Playwright)
- Album creation and deletion
- Photo addition and removal
- Drag-and-drop reordering
- Lazy loading behavior
- Auto-save and recovery
- Performance benchmarks

### Test Data
- Generate test albums with varying sizes
- Use placeholder images for photo tests
- Mock File System Access API in tests

## Summary

All technical decisions support the requirements:
- ✅ Vanilla JS with minimal dependencies
- ✅ Vite for build tooling
- ✅ SQLite for metadata storage
- ✅ Local-first architecture
- ✅ Performance targets achievable
- ✅ Security requirements met
- ✅ Browser compatibility ensured

**Ready for Phase 1: Design & Contracts**