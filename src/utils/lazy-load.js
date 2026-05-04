// Lazy loading utility using Intersection Observer

/**
 * Initialize lazy loading for elements
 * @param {string} selector - CSS selector for elements to lazy load
 * @param {Function} onIntersect - Callback when element intersects
 * @param {Object} options - Intersection Observer options
 * @returns {IntersectionObserver} Observer instance
 */
export function initLazyLoad(selector, onIntersect, options = {}) {
  const defaultOptions = {
    root: null,
    rootMargin: '50px',
    threshold: 0.1
  };
  
  const observerOptions = { ...defaultOptions, ...options };
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        onIntersect(entry.target, entry);
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);
  
  // Observe all matching elements
  const elements = document.querySelectorAll(selector);
  elements.forEach(el => observer.observe(el));
  
  return observer;
}

/**
 * Lazy load images
 * @param {string} selector - CSS selector for images
 * @returns {IntersectionObserver} Observer instance
 */
export function lazyLoadImages(selector = 'img[data-src]') {
  return initLazyLoad(selector, (img) => {
    const src = img.dataset.src;
    if (src) {
      img.src = src;
      img.removeAttribute('data-src');
      img.classList.add('loaded');
    }
  });
}

/**
 * Lazy load album cards with pagination
 * @param {HTMLElement} container - Container element
 * @param {Function} loadMore - Callback to load more items
 * @returns {IntersectionObserver} Observer instance
 */
export function lazyLoadAlbums(container, loadMore) {
  // Create sentinel element at the end of the list
  const sentinel = document.createElement('div');
  sentinel.className = 'lazy-load-sentinel';
  sentinel.style.height = '1px';
  container.appendChild(sentinel);
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        loadMore();
      }
    });
  }, {
    root: null,
    rootMargin: '100px',
    threshold: 0
  });
  
  observer.observe(sentinel);
  
  return observer;
}

/**
 * Create a loading spinner element
 * @returns {HTMLElement} Spinner element
 */
export function createLoadingSpinner() {
  const spinner = document.createElement('div');
  spinner.className = 'loading-spinner';
  spinner.innerHTML = `
    <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-width="3" opacity="0.3"/>
      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-width="3" 
              stroke-dasharray="90 150" stroke-linecap="round">
        <animateTransform attributeName="transform" type="rotate" from="0 20 20" to="360 20 20" 
                          dur="1s" repeatCount="indefinite"/>
      </circle>
    </svg>
  `;
  return spinner;
}

// Made with Bob
