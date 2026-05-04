// Keyboard shortcuts utility

/**
 * Keyboard shortcut manager
 */
class KeyboardShortcuts {
  constructor() {
    this.shortcuts = new Map();
    this.enabled = true;
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  /**
   * Register a keyboard shortcut
   * @param {string} key - Key combination (e.g., 'ctrl+s', 'escape')
   * @param {Function} handler - Handler function
   * @param {string} description - Description of the shortcut
   */
  register(key, handler, description = '') {
    const normalizedKey = this.normalizeKey(key);
    this.shortcuts.set(normalizedKey, { handler, description });
  }

  /**
   * Unregister a keyboard shortcut
   * @param {string} key - Key combination
   */
  unregister(key) {
    const normalizedKey = this.normalizeKey(key);
    this.shortcuts.delete(normalizedKey);
  }

  /**
   * Enable keyboard shortcuts
   */
  enable() {
    if (!this.enabled) {
      this.enabled = true;
      document.addEventListener('keydown', this.handleKeyDown);
    }
  }

  /**
   * Disable keyboard shortcuts
   */
  disable() {
    if (this.enabled) {
      this.enabled = false;
      document.removeEventListener('keydown', this.handleKeyDown);
    }
  }

  /**
   * Handle keydown event
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleKeyDown(event) {
    if (!this.enabled) return;

    // Don't trigger shortcuts when typing in inputs
    const target = event.target;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      // Allow Escape key even in inputs
      if (event.key !== 'Escape') {
        return;
      }
    }

    const key = this.getKeyFromEvent(event);
    const shortcut = this.shortcuts.get(key);

    if (shortcut) {
      event.preventDefault();
      shortcut.handler(event);
    }
  }

  /**
   * Get normalized key from event
   * @param {KeyboardEvent} event - Keyboard event
   * @returns {string} Normalized key
   */
  getKeyFromEvent(event) {
    const parts = [];

    if (event.ctrlKey || event.metaKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');

    const key = event.key.toLowerCase();
    parts.push(key);

    return parts.join('+');
  }

  /**
   * Normalize key combination
   * @param {string} key - Key combination
   * @returns {string} Normalized key
   */
  normalizeKey(key) {
    return key.toLowerCase().replace(/\s+/g, '');
  }

  /**
   * Get all registered shortcuts
   * @returns {Array} List of shortcuts
   */
  getShortcuts() {
    const shortcuts = [];
    for (const [key, { description }] of this.shortcuts) {
      shortcuts.push({ key, description });
    }
    return shortcuts;
  }
}

// Global keyboard shortcuts instance
export const keyboard = new KeyboardShortcuts();

/**
 * Initialize default keyboard shortcuts
 * @param {Object} handlers - Handler functions
 */
export function initDefaultShortcuts(handlers = {}) {
  const {
    onCreateAlbum,
    onSearch,
    onEscape,
    onHelp,
    onDelete,
    onSelectAll
  } = handlers;

  // Create album: Ctrl+N
  if (onCreateAlbum) {
    keyboard.register('ctrl+n', onCreateAlbum, 'Create new album');
  }

  // Search: Ctrl+F
  if (onSearch) {
    keyboard.register('ctrl+f', onSearch, 'Search albums');
  }

  // Escape: Close modals/cancel
  if (onEscape) {
    keyboard.register('escape', onEscape, 'Close/Cancel');
  }

  // Help: ?
  if (onHelp) {
    keyboard.register('shift+/', onHelp, 'Show keyboard shortcuts');
  }

  // Delete: Delete key
  if (onDelete) {
    keyboard.register('delete', onDelete, 'Delete selected item');
  }

  // Select all: Ctrl+A
  if (onSelectAll) {
    keyboard.register('ctrl+a', onSelectAll, 'Select all');
  }

  // Enable shortcuts
  keyboard.enable();
}

/**
 * Show keyboard shortcuts help modal
 */
export function showKeyboardHelp() {
  const shortcuts = keyboard.getShortcuts();
  
  const html = `
    <div class="keyboard-help-modal">
      <div class="keyboard-help-content">
        <h2>Keyboard Shortcuts</h2>
        <div class="shortcuts-list">
          ${shortcuts.map(({ key, description }) => `
            <div class="shortcut-item">
              <kbd>${formatKey(key)}</kbd>
              <span>${description}</span>
            </div>
          `).join('')}
        </div>
        <button class="btn-primary" onclick="this.closest('.keyboard-help-modal').remove()">
          Close
        </button>
      </div>
    </div>
  `;
  
  const modal = document.createElement('div');
  modal.innerHTML = html;
  document.body.appendChild(modal.firstElementChild);
}

/**
 * Format key for display
 * @param {string} key - Key combination
 * @returns {string} Formatted key
 */
function formatKey(key) {
  return key
    .split('+')
    .map(part => {
      switch (part) {
        case 'ctrl': return '⌘/Ctrl';
        case 'alt': return 'Alt';
        case 'shift': return 'Shift';
        default: return part.toUpperCase();
      }
    })
    .join(' + ');
}

// Made with Bob
