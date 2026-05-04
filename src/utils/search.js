// Search utility for albums and photos

/**
 * Search albums by name
 * @param {Array} albums - List of albums
 * @param {string} query - Search query
 * @returns {Array} Filtered albums
 */
export function searchAlbums(albums, query) {
  if (!query || query.trim() === '') {
    return albums;
  }
  
  const normalizedQuery = query.toLowerCase().trim();
  
  return albums.filter(album => {
    const name = album.name.toLowerCase();
    return name.includes(normalizedQuery);
  });
}

/**
 * Search photos by filename
 * @param {Array} photos - List of photos
 * @param {string} query - Search query
 * @returns {Array} Filtered photos
 */
export function searchPhotos(photos, query) {
  if (!query || query.trim() === '') {
    return photos;
  }
  
  const normalizedQuery = query.toLowerCase().trim();
  
  return photos.filter(photo => {
    const filename = photo.filename.toLowerCase();
    return filename.includes(normalizedQuery);
  });
}

/**
 * Highlight search matches in text
 * @param {string} text - Text to highlight
 * @param {string} query - Search query
 * @returns {string} HTML with highlighted matches
 */
export function highlightMatches(text, query) {
  if (!query || query.trim() === '') {
    return escapeHtml(text);
  }
  
  const normalizedQuery = query.toLowerCase().trim();
  const normalizedText = text.toLowerCase();
  const index = normalizedText.indexOf(normalizedQuery);
  
  if (index === -1) {
    return escapeHtml(text);
  }
  
  const before = text.substring(0, index);
  const match = text.substring(index, index + query.length);
  const after = text.substring(index + query.length);
  
  return `${escapeHtml(before)}<mark class="search-highlight">${escapeHtml(match)}</mark>${escapeHtml(after)}`;
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Made with Bob
