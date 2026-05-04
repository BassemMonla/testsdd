// Pagination utility for album list

/**
 * Paginate an array of items
 * @param {Array} items - Items to paginate
 * @param {number} page - Current page (1-based)
 * @param {number} pageSize - Items per page
 * @returns {Object} Pagination result
 */
export function paginate(items, page = 1, pageSize = 20) {
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const currentPage = Math.max(1, Math.min(page, totalPages || 1));
  
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  
  const paginatedItems = items.slice(startIndex, endIndex);
  
  return {
    items: paginatedItems,
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
    startIndex,
    endIndex: Math.min(endIndex, totalItems)
  };
}

/**
 * Create pagination controls HTML
 * @param {Object} paginationInfo - Pagination information
 * @param {Function} onPageChange - Callback when page changes
 * @returns {string} HTML string
 */
export function createPaginationControls(paginationInfo, onPageChange) {
  const { currentPage, totalPages, hasPreviousPage, hasNextPage } = paginationInfo;
  
  if (totalPages <= 1) {
    return '';
  }
  
  return `
    <div class="pagination-controls">
      <button 
        class="pagination-btn pagination-prev" 
        ${!hasPreviousPage ? 'disabled' : ''}
        data-page="${currentPage - 1}"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path fill-rule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/>
        </svg>
        Previous
      </button>
      
      <span class="pagination-info">
        Page ${currentPage} of ${totalPages}
      </span>
      
      <button 
        class="pagination-btn pagination-next" 
        ${!hasNextPage ? 'disabled' : ''}
        data-page="${currentPage + 1}"
      >
        Next
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path fill-rule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
        </svg>
      </button>
    </div>
  `;
}

/**
 * Attach pagination event listeners
 * @param {HTMLElement} container - Container with pagination controls
 * @param {Function} onPageChange - Callback when page changes
 */
export function attachPaginationListeners(container, onPageChange) {
  const buttons = container.querySelectorAll('.pagination-btn');
  
  buttons.forEach(button => {
    button.addEventListener('click', (e) => {
      const page = parseInt(e.currentTarget.dataset.page);
      if (!isNaN(page) && onPageChange) {
        onPageChange(page);
      }
    });
  });
}

// Made with Bob
