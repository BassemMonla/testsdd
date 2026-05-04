// Date utility functions for album organization

/**
 * Compute date group for an album based on creation timestamp
 * @param {number} createdAt - Unix timestamp (milliseconds)
 * @returns {string} Date group: 'Today', 'This Week', 'This Month', or 'Earlier'
 */
export function computeDateGroup(createdAt) {
  const now = Date.now();
  const diff = now - createdAt;
  
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const ONE_WEEK = 7 * ONE_DAY;
  const ONE_MONTH = 30 * ONE_DAY;
  
  if (diff < ONE_DAY) return 'Today';
  if (diff < ONE_WEEK) return 'This Week';
  if (diff < ONE_MONTH) return 'This Month';
  return 'Earlier';
}

/**
 * Format timestamp for display
 * @param {number} timestamp - Unix timestamp (milliseconds)
 * @returns {string} Formatted date string
 */
export function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  
  // Today: show time only
  if (isSameDay(date, now)) {
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  }
  
  // This year: show month and day
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  }
  
  // Other years: show full date
  return date.toLocaleDateString('en-US', { 
    year: 'numeric',
    month: 'short', 
    day: 'numeric' 
  });
}

/**
 * Format timestamp as relative time (e.g., "2 hours ago")
 * @param {number} timestamp - Unix timestamp (milliseconds)
 * @returns {string} Relative time string
 */
export function formatRelativeTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  
  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  if (days < 7) return `${days} day${days !== 1 ? 's' : ''} ago`;
  if (weeks < 4) return `${weeks} week${weeks !== 1 ? 's' : ''} ago`;
  if (months < 12) return `${months} month${months !== 1 ? 's' : ''} ago`;
  return `${years} year${years !== 1 ? 's' : ''} ago`;
}

/**
 * Check if two dates are on the same day
 * @param {Date} date1 - First date
 * @param {Date} date2 - Second date
 * @returns {boolean} True if same day
 */
function isSameDay(date1, date2) {
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate();
}

/**
 * Get date group display order
 * @param {string} dateGroup - Date group name
 * @returns {number} Sort order (lower = more recent)
 */
export function getDateGroupOrder(dateGroup) {
  const order = {
    'Today': 0,
    'This Week': 1,
    'This Month': 2,
    'Earlier': 3
  };
  return order[dateGroup] ?? 999;
}

/**
 * Get all date groups in display order
 * @returns {Array<string>} Array of date group names
 */
export function getAllDateGroups() {
  return ['Today', 'This Week', 'This Month', 'Earlier'];
}

/**
 * Check if a date group needs updating
 * @param {number} createdAt - Album creation timestamp
 * @param {string} currentGroup - Current date group
 * @returns {boolean} True if group needs updating
 */
export function needsDateGroupUpdate(createdAt, currentGroup) {
  const computedGroup = computeDateGroup(createdAt);
  return computedGroup !== currentGroup;
}

/**
 * Get timestamp for start of today
 * @returns {number} Unix timestamp (milliseconds)
 */
export function getStartOfToday() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.getTime();
}

/**
 * Get timestamp for start of this week (Sunday)
 * @returns {number} Unix timestamp (milliseconds)
 */
export function getStartOfWeek() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day;
  const sunday = new Date(now.setDate(diff));
  sunday.setHours(0, 0, 0, 0);
  return sunday.getTime();
}

/**
 * Get timestamp for start of this month
 * @returns {number} Unix timestamp (milliseconds)
 */
export function getStartOfMonth() {
  const now = new Date();
  now.setDate(1);
  now.setHours(0, 0, 0, 0);
  return now.getTime();
}

/**
 * Format file timestamp from File object
 * @param {File} file - File object
 * @returns {number} Unix timestamp (milliseconds)
 */
export function getFileTimestamp(file) {
  return file.lastModified || Date.now();
}

// Made with Bob
