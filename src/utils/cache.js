// Cache utility for thumbnail and data caching

/**
 * Simple in-memory cache with LRU eviction
 */
class Cache {
  constructor(maxSize = 100) {
    this.maxSize = maxSize;
    this.cache = new Map();
  }

  /**
   * Get item from cache
   * @param {string} key - Cache key
   * @returns {*} Cached value or undefined
   */
  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }
    
    // Move to end (most recently used)
    const value = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, value);
    
    return value;
  }

  /**
   * Set item in cache
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   */
  set(key, value) {
    // Remove if exists (to update position)
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    
    // Add to end
    this.cache.set(key, value);
    
    // Evict oldest if over size
    if (this.cache.size > this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
  }

  /**
   * Check if key exists in cache
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists
   */
  has(key) {
    return this.cache.has(key);
  }

  /**
   * Remove item from cache
   * @param {string} key - Cache key
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Get cache size
   * @returns {number} Number of items in cache
   */
  get size() {
    return this.cache.size;
  }
}

// Global thumbnail cache
export const thumbnailCache = new Cache(200);

// Global query cache
export const queryCache = new Cache(50);

/**
 * Cache a thumbnail
 * @param {number} photoId - Photo ID
 * @param {string} thumbnailData - Thumbnail data URL
 */
export function cacheThumbnail(photoId, thumbnailData) {
  thumbnailCache.set(`photo_${photoId}`, thumbnailData);
}

/**
 * Get cached thumbnail
 * @param {number} photoId - Photo ID
 * @returns {string|undefined} Thumbnail data URL or undefined
 */
export function getCachedThumbnail(photoId) {
  return thumbnailCache.get(`photo_${photoId}`);
}

/**
 * Cache query result
 * @param {string} queryKey - Query identifier
 * @param {*} result - Query result
 * @param {number} ttl - Time to live in milliseconds (default: 5 minutes)
 */
export function cacheQuery(queryKey, result, ttl = 300000) {
  const cacheEntry = {
    data: result,
    timestamp: Date.now(),
    ttl
  };
  queryCache.set(queryKey, cacheEntry);
}

/**
 * Get cached query result
 * @param {string} queryKey - Query identifier
 * @returns {*} Cached result or undefined
 */
export function getCachedQuery(queryKey) {
  const entry = queryCache.get(queryKey);
  
  if (!entry) {
    return undefined;
  }
  
  // Check if expired
  if (Date.now() - entry.timestamp > entry.ttl) {
    queryCache.delete(queryKey);
    return undefined;
  }
  
  return entry.data;
}

/**
 * Invalidate query cache
 * @param {string} pattern - Pattern to match (supports wildcards)
 */
export function invalidateQueryCache(pattern) {
  if (pattern === '*') {
    queryCache.clear();
    return;
  }
  
  // Simple pattern matching
  const regex = new RegExp(pattern.replace('*', '.*'));
  const keysToDelete = [];
  
  for (const [key] of queryCache.cache) {
    if (regex.test(key)) {
      keysToDelete.push(key);
    }
  }
  
  keysToDelete.forEach(key => queryCache.delete(key));
}

// Made with Bob
