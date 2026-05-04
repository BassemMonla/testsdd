// Debounce utility for performance optimization

/**
 * Create a debounced function that delays execution
 * @param {Function} func - Function to debounce
 * @param {number} wait - Delay in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
  let timeout;
  
  const debounced = function(...args) {
    const context = this;
    
    clearTimeout(timeout);
    
    timeout = setTimeout(() => {
      func.apply(context, args);
    }, wait);
  };
  
  // Add cancel method
  debounced.cancel = function() {
    clearTimeout(timeout);
  };
  
  // Add flush method to execute immediately
  debounced.flush = function(...args) {
    clearTimeout(timeout);
    func.apply(this, args);
  };
  
  return debounced;
}

/**
 * Create a throttled function that limits execution rate
 * @param {Function} func - Function to throttle
 * @param {number} limit - Minimum time between executions in milliseconds
 * @returns {Function} Throttled function
 */
export function throttle(func, limit = 300) {
  let inThrottle;
  let lastResult;
  
  return function(...args) {
    const context = this;
    
    if (!inThrottle) {
      lastResult = func.apply(context, args);
      inThrottle = true;
      
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
    
    return lastResult;
  };
}

// Made with Bob
