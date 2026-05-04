# Photo Album Organizer

A modern, local-first photo album management application built with vanilla JavaScript and IndexedDB.

## Features

### Core Functionality
- ✅ Create and manage photo albums
- ✅ Add photos to albums with drag-and-drop support
- ✅ Automatic thumbnail generation
- ✅ Date-based album grouping (Today, This Week, This Month, Earlier)
- ✅ Drag-and-drop album reordering
- ✅ Full-size photo viewer with keyboard navigation

### Performance
- ✅ Thumbnail caching for faster loading
- ✅ Query result caching (5-minute TTL)
- ✅ Lazy loading with Intersection Observer
- ✅ Pagination support (20 items per page)
- ✅ Debounced search and auto-save
- ✅ Optimistic concurrency control

### Additional Features
- ✅ Album search with real-time filtering
- ✅ Keyboard shortcuts for common actions
- ✅ Database export/import (JSON format)
- ✅ Storage statistics and usage tracking
- ✅ Toast notifications for user feedback
- ✅ Responsive design for mobile and desktop

## Technology Stack

- **Frontend**: Vanilla JavaScript (ES6+)
- **Database**: IndexedDB via Dexie.js
- **Build Tool**: Vite
- **Testing**: Vitest (unit tests), Playwright (E2E tests)
- **Code Quality**: ESLint, Prettier

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Development

```bash
# Run tests
npm test

# Run E2E tests
npm run test:e2e

# Lint code
npm run lint

# Format code
npm run format
```

## Project Structure

```
photo-album-organizer/
├── src/
│   ├── db/              # Database initialization and schema
│   ├── services/        # Business logic (albums, photos, validation)
│   ├── ui/              # UI components (album list, photo grid, modals)
│   ├── utils/           # Utilities (cache, debounce, search, keyboard)
│   ├── styles/          # CSS files
│   └── main.js          # Application entry point
├── tests/               # Test files
├── public/              # Static assets
└── index.html           # HTML entry point
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` | Create new album |
| `Ctrl+F` | Focus search |
| `Escape` | Close modal/Clear search |
| `Shift+?` | Show keyboard shortcuts |
| `Delete` | Delete selected item |

## Database Schema

### Albums Table
- `id` (auto-increment)
- `name` (string)
- `created_at` (ISO timestamp)
- `updated_at` (ISO timestamp)
- `display_order` (number)
- `version` (number, for optimistic concurrency)

### Photos Table
- `id` (auto-increment)
- `filename` (string)
- `file_size` (number)
- `mime_type` (string)
- `width` (number)
- `height` (number)
- `taken_at` (ISO timestamp, nullable)
- `added_at` (ISO timestamp)
- `thumbnail_data` (base64 string)

### Album_Photos Table (Junction)
- `id` (auto-increment)
- `album_id` (foreign key)
- `photo_id` (foreign key)
- `added_at` (ISO timestamp)
- `display_order` (number)

## Features in Detail

### Local-First Architecture
All data is stored locally in IndexedDB. No server required. Your photos never leave your device.

### Thumbnail Generation
Photos are automatically resized to 200px thumbnails using Canvas API for fast loading.

### Caching Strategy
- **Thumbnail Cache**: LRU cache with 200 item limit
- **Query Cache**: 5-minute TTL with pattern-based invalidation
- **Cache invalidation**: Automatic on data mutations

### File Validation
- Magic number verification for image files
- Supported formats: JPEG, PNG, GIF, WebP
- File size limits and type checking

### Drag-and-Drop
- Visual feedback during drag (opacity, rotation, highlighting)
- Reordering within date groups
- Smooth animations

### Export/Import
- Export entire database to JSON
- Import with option to clear existing data
- Preserves all albums, photos, and associations

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

Requires support for:
- IndexedDB
- File System Access API (with fallback)
- Intersection Observer
- ES6+ features

## Performance Considerations

- Thumbnails are generated asynchronously to avoid blocking UI
- Large photo collections use pagination and lazy loading
- Query results are cached to reduce database reads
- Debounced search prevents excessive filtering

## Security

- No external dependencies for core functionality
- XSS prevention through HTML escaping
- File validation with magic number checking
- No data sent to external servers

## Contributing

This is a demonstration project. Feel free to fork and modify for your needs.

## License

MIT License - See LICENSE file for details

## Acknowledgments

Built with:
- [Dexie.js](https://dexie.org/) - IndexedDB wrapper
- [Vite](https://vitejs.dev/) - Build tool
- [Vitest](https://vitest.dev/) - Testing framework
- [Playwright](https://playwright.dev/) - E2E testing

---

Made with Bob - AI-Assisted Development